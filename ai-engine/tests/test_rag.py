import tempfile
import unittest
from pathlib import Path

from src.rag import (
    RunbookRetriever,
    chunk_markdown,
)


class FakeEmbedder:
    """Deterministic embeddings for offline unit tests."""

    def embed(self, texts):
        for text in texts:
            value = text.lower()

            if "checkout" in value:
                yield [1.0, 0.0]

            elif "latency" in value:
                yield [0.0, 1.0]

            else:
                yield [0.5, 0.5]


class TestRunbookRetrieval(unittest.TestCase):

    def test_markdown_chunking_preserves_sections(self):
        markdown = """
# Symptoms

Checkout requests return HTTP 503.

# Investigation Steps

Inspect the checkout service and its dependencies.
"""

        chunks = chunk_markdown(markdown, "service-unavailable.md")

        self.assertEqual(len(chunks), 2)
        self.assertEqual(chunks[0].section, "Symptoms")
        self.assertEqual(chunks[1].section, "Investigation Steps")
        self.assertEqual(chunks[0].source, "service-unavailable.md")

    def test_retrieval_ranks_relevant_runbook(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            directory = Path(temp_dir)

            (directory / "checkout.md").write_text(
                "# Checkout\n\nInvestigate checkout service failures.",
                encoding="utf-8",
            )

            (directory / "latency.md").write_text(
                "# Latency\n\nInvestigate high latency and slow responses.",
                encoding="utf-8",
            )

            retriever = RunbookRetriever(
                runbooks_dir=directory,
                embedder=FakeEmbedder(),
            )

            results = retriever.retrieve("checkout", top_k=2)

            self.assertEqual(len(results), 2)
            self.assertEqual(results[0].source, "checkout.md")
            self.assertGreaterEqual(results[0].score, results[1].score)

    def test_empty_query_is_rejected(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            directory = Path(temp_dir)

            (directory / "sample.md").write_text(
                "# Sample\n\nSample runbook content.",
                encoding="utf-8",
            )

            retriever = RunbookRetriever(
                runbooks_dir=directory,
                embedder=FakeEmbedder(),
            )

            with self.assertRaises(ValueError):
                retriever.retrieve("   ")


if __name__ == "__main__":
    unittest.main()
