"""Turns every catalog film into a small vector, so the site can find similar films.

    python embed.py <data dir>

Reads <data dir>/catalog.json and the film details in <data dir>/cache/films.json,
writes <data dir>/vectors.bin: one row of DIMS signed bytes per catalog film, in
catalog order.
"""

import json
import sys
from pathlib import Path

import numpy as np

MODEL = "sentence-transformers/all-MiniLM-L6-v2"
DIMS = 128


def film_text(film: dict) -> str:
    # the title is left out on purpose: films that share a word in the title
    # aren't alike for that reason.
    parts = [
        ", ".join(film["genres"]),
        ", ".join(film.get("keywords", [])),
        film.get("overview") or "",
        "Directed by " + ", ".join(film["directors"]) if film["directors"] else "",
    ]
    return ". ".join(p for p in parts if p)


def embed(texts: list[str]) -> np.ndarray:
    import torch
    from transformers import AutoModel, AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(MODEL)
    model = AutoModel.from_pretrained(MODEL).eval()
    # texts of about the same length go in the same batch, so less time goes into padding.
    order = sorted(range(len(texts)), key=lambda i: len(texts[i]))
    rows = []
    with torch.no_grad():
        for start in range(0, len(texts), 128):
            batch = tokenizer(
                [texts[i] for i in order[start : start + 128]],
                padding=True,
                truncation=True,
                max_length=256,
                return_tensors="pt",
            )
            tokens = model(**batch).last_hidden_state
            # mean of the token vectors, ignoring padding. this is how the model was trained.
            mask = batch["attention_mask"].unsqueeze(-1).float()
            rows.append(((tokens * mask).sum(1) / mask.sum(1)).numpy())
    vectors = np.empty((len(texts), rows[0].shape[1]), dtype=np.float32)
    vectors[order] = np.concatenate(rows)
    return vectors


def reduce(vectors: np.ndarray, dims: int) -> np.ndarray:
    """Keeps the directions that tell films apart the most (PCA), then scales rows to length 1."""
    centered = vectors - vectors.mean(axis=0)
    _, _, components = np.linalg.svd(centered, full_matrices=False)
    reduced = centered @ components[:dims].T
    return reduced / np.linalg.norm(reduced, axis=1, keepdims=True)


def to_bytes(vectors: np.ndarray) -> bytes:
    # each row is scaled on its own to use the whole -127..127 range. the site
    # only compares directions, so the scale doesn't matter there.
    scale = 127 / np.abs(vectors).max(axis=1, keepdims=True)
    return np.round(vectors * scale).astype(np.int8).tobytes()


def main(data_dir: Path) -> None:
    catalog = json.loads((data_dir / "catalog.json").read_text(encoding="utf-8"))
    films = json.loads((data_dir / "cache" / "films.json").read_text(encoding="utf-8"))
    texts = [film_text(films[str(f["tmdbId"])]) for f in catalog]
    print(f"Embedding {len(texts)} films", flush=True)
    vectors = reduce(embed(texts), DIMS)
    (data_dir / "vectors.bin").write_bytes(to_bytes(vectors))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
