from dataclasses import dataclass
from math import sqrt
from pathlib import Path
from typing import Iterable


AI_ENGINE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_RUNBOOK_DIR = AI_ENGINE_DIR / "knowledge-base" / "runbooks"
DEFAULT_MODEL = "BAAI/bge-small-en-v1.5"


@dataclass(frozen=True)
class RunbookChunk:
    source: str
    section: str
    text: str


@dataclass(frozen=True)
class RetrievedRunbook:
    source: str
    section: str
    text: str
    score: float


def chunk_markdown(
    content: str,
    source: str,
    max_chars: int = 1200,
) -> list[RunbookChunk]:
    """Split Markdown into paragraph-based chunks while retaining headings."""
    chunks: list[RunbookChunk] = []
    current_section = "Overview"
    paragraphs: list[str] = []

    def flush_paragraphs() -> None:
        nonlocal paragraphs

        if not paragraphs:
            return

        combined = "\n\n".join(paragraphs).strip()
        heading = f"Section: {current_section}\n\n"

        while len(combined) > max_chars:
            split_at = combined.rfind(" ", 0, max_chars)
            if split_at < 1:
                split_at = max_chars

            piece = combined[:split_at].strip()
            if piece:
                chunks.append(
                    RunbookChunk(
                        source=source,
                        section=current_section,
                        text=heading + piece,
                    )
                )

            combined = combined[split_at:].strip()

        if combined:
            chunks.append(
                RunbookChunk(
                    source=source,
                    section=current_section,
                    text=heading + combined,
                )
            )

        paragraphs = []

    for line in content.splitlines():
        stripped = line.strip()

        if stripped.startswith("#"):
            flush_paragraphs()
            current_section = stripped.lstrip("#").strip() or "Overview"
        elif not stripped:
            flush_paragraphs()
        else:
            paragraphs.append(stripped)

    flush_paragraphs()
    return chunks


def load_runbook_chunks(
    directory: Path = DEFAULT_RUNBOOK_DIR,
) -> list[RunbookChunk]:
    """Load and chunk every Markdown runbook in the knowledge base."""
    if not directory.exists():
        raise RuntimeError(f"Runbook directory does not exist: {directory}")

    chunks: list[RunbookChunk] = []

    for path in sorted(directory.glob("*.md")):
        content = path.read_text(encoding="utf-8")
        chunks.extend(chunk_markdown(content, source=path.name))

    if not chunks:
        raise RuntimeError("No Markdown runbooks were found.")

    return chunks


def cosine_similarity(
    first: Iterable[float],
    second: Iterable[float],
) -> float:
    first_values = list(first)
    second_values = list(second)

    if len(first_values) != len(second_values):
        raise ValueError("Embedding dimensions do not match.")

    dot_product = sum(a * b for a, b in zip(first_values, second_values))
    first_norm = sqrt(sum(value * value for value in first_values))
    second_norm = sqrt(sum(value * value for value in second_values))

    if first_norm == 0 or second_norm == 0:
        return 0.0

    return dot_product / (first_norm * second_norm)


class RunbookRetriever:
    """Local semantic search over Nexora's Markdown runbooks."""

    def __init__(
        self,
        runbooks_dir: Path = DEFAULT_RUNBOOK_DIR,
        embedder=None,
        model_name: str = DEFAULT_MODEL,
    ):
        self.chunks = load_runbook_chunks(runbooks_dir)
        self.embedder = embedder
        self.model_name = model_name
        self._vectors: list[list[float]] | None = None

    def _get_embedder(self):
        if self.embedder is None:
            from fastembed import TextEmbedding

            self.embedder = TextEmbedding(model_name=self.model_name)

        return self.embedder

    def _build_index(self) -> None:
        if self._vectors is not None:
            return

        embedder = self._get_embedder()
        embeddings = embedder.embed([chunk.text for chunk in self.chunks])
        self._vectors = [
            [float(value) for value in vector]
            for vector in embeddings
        ]

        if len(self._vectors) != len(self.chunks):
            raise RuntimeError("Embedding count does not match runbook chunks.")

    def retrieve(
        self,
        query: str,
        top_k: int = 3,
    ) -> list[RetrievedRunbook]:
        if not query.strip():
            raise ValueError("Retrieval query cannot be empty.")

        if top_k < 1:
            raise ValueError("top_k must be at least 1.")

        self._build_index()
        embedder = self._get_embedder()

        query_vector = next(iter(embedder.embed([query])))
        query_vector = [float(value) for value in query_vector]

        scored_chunks = []

        for chunk, vector in zip(self.chunks, self._vectors):
            score = cosine_similarity(query_vector, vector)
            scored_chunks.append((score, chunk))

        scored_chunks.sort(key=lambda item: item[0], reverse=True)

        return [
            RetrievedRunbook(
                source=chunk.source,
                section=chunk.section,
                text=chunk.text,
                score=score,
            )
            for score, chunk in scored_chunks[:top_k]
        ]
