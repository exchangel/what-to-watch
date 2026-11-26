import numpy as np

from embed import film_text, reduce, to_bytes


def test_film_text_leaves_out_the_title_and_empty_parts():
    film = {
        "title": "Stalker",
        "genres": ["Drama", "Science Fiction"],
        "keywords": ["zone"],
        "overview": "A guide leads two men into the Zone.",
        "directors": ["Andrei Tarkovsky"],
    }
    text = film_text(film)
    assert "Stalker" not in text
    assert text.startswith("Drama, Science Fiction. zone. A guide")
    assert text.endswith("Directed by Andrei Tarkovsky")
    assert film_text({**film, "keywords": [], "overview": None, "directors": []}) == (
        "Drama, Science Fiction"
    )


def test_reduce_gives_rows_of_length_one():
    rng = np.random.default_rng(1)
    reduced = reduce(rng.normal(size=(50, 16)), 4)
    assert reduced.shape == (50, 4)
    assert np.allclose(np.linalg.norm(reduced, axis=1), 1)


def test_to_bytes_keeps_the_direction():
    vectors = np.array([[0.6, -0.8], [1.0, 0.0]])
    rows = np.frombuffer(to_bytes(vectors), dtype=np.int8).reshape(2, 2)
    assert rows.tolist() == [[95, -127], [127, 0]]
