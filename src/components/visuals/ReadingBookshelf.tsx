import { useState } from 'react'

type ShelfBook = {
  id: number
  title: string
  author: string
  totalPages: number
  currentPage: number
  status: 'Reading' | 'Want to read' | 'Finished'
}

const spinePalette = ['#dc2626', '#18181b', '#ca8a04', '#991b1b', '#3f3f46', '#b91c1c']

export default function ReadingBookshelf({ books }: { books: ShelfBook[] }) {
  const [selected, setSelected] = useState<ShelfBook | null>(null)

  if (books.length === 0) return null

  const active = selected ?? books[0]
  const activePct = active.totalPages > 0 ? Math.min(100, Math.round((active.currentPage / active.totalPages) * 100)) : 0

  return (
    <section className="panel bookshelf-card" aria-label="Your reading bookshelf">
      <div className="visual-card-head" style={{ marginBottom: 12 }}>
        <div>
          <span className="section-kicker">YOUR BOOKSHELF</span>
          <h3>{books.length} {books.length === 1 ? 'book' : 'books'} on your shelf</h3>
          <p>Hover or tap a spine to peek at your reading progress.</p>
        </div>
      </div>

      <div className="bookshelf-stage">
        {books.map((book, index) => {
          const pct = book.totalPages > 0 ? Math.min(100, Math.round((book.currentPage / book.totalPages) * 100)) : 0
          const height = 104 + ((book.title.length * 7) % 34)
          const tilt = index % 3 === 0 ? -1.8 : index % 3 === 1 ? 1.5 : 0
          return (
            <button
              key={book.id}
              type="button"
              className="shelf-spine"
              style={{
                background: spinePalette[index % spinePalette.length],
                height,
                transform: `rotate(${tilt}deg)`,
              }}
              aria-label={`${book.title} by ${book.author}, ${pct}% read`}
              onMouseEnter={() => setSelected(book)}
              onFocus={() => setSelected(book)}
              onClick={() => setSelected(book)}
            >
              <span className="shelf-spine-title">{book.title}</span>
              <span className="shelf-spine-pct">{pct}%</span>
            </button>
          )
        })}
        <div className="bookshelf-plank" aria-hidden="true" />
      </div>

      <div className="shelf-tooltip">
        <div>
          <strong>{active.title}</strong>
          <span> · {active.author}</span>
        </div>
        <span>
          {active.status} · {active.currentPage}/{active.totalPages} pages ({activePct}%)
        </span>
      </div>
    </section>
  )
}
