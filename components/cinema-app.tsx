"use client"

import Image from "next/image"
import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowDown, ArrowLeft, ArrowRight, Armchair, ArrowUpRight, Check, Clapperboard, Clock3, Film, LayoutDashboard, MapPin, Menu, Plus, Printer, Search, Ticket, TicketCheck, X } from "lucide-react"
import { Booking, Genre, Movie, SeatCategory, genres, getMarkup, getMoviePrice, getSeatCategory, money, movies, seatCategories } from "@/lib/cinema-data"

type View = "home" | "movies" | "bookings" | "overview" | "details" | "booking" | "ticket"
type SavedState = { bookings: Booking[]; nextId: number }
const STORAGE_KEY = "smart-cinema-prototype-v1"
const featured = movies[1]

export function CinemaApp() {
  const [view, setView] = useState<View>("home")
  const [filter, setFilter] = useState<Genre>("All films")
  const [query, setQuery] = useState("")
  const [activeMovie, setActiveMovie] = useState<Movie>(featured)
  const [activeCategory, setActiveCategory] = useState<SeatCategory>("Standard")
  const [selectedSeat, setSelectedSeat] = useState<number | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [nextId, setNextId] = useState(100)
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState("")
  const [mobileNav, setMobileNav] = useState(false)
  const [ticketBooking, setTicketBooking] = useState<Booking | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as SavedState
        if (Array.isArray(parsed.bookings) && typeof parsed.nextId === "number") {
          setBookings(parsed.bookings)
          setNextId(parsed.nextId)
        }
      }
    } catch {
      setNotice("Saved prototype data could not be read. New bookings will still work.")
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ bookings, nextId } satisfies SavedState))
  }, [bookings, nextId, ready])

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(""), 3200)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const reservedSeats = useMemo(() => new Set(bookings.map((booking) => booking.seat)), [bookings])
  const visibleMovies = useMemo(() => movies.filter((movie) => (filter === "All films" || movie.genre === filter) && movie.title.toLowerCase().includes(query.trim().toLowerCase())), [filter, query])
  const currentCategory = seatCategories.find((category) => category.name === activeCategory)!
  const availableCount = 35 - reservedSeats.size
  const revenue = bookings.reduce((total, booking) => total + booking.total, 0)
  const finalMoviePrice = getMoviePrice(activeMovie)
  const activeSeat = selectedSeat ? getSeatCategory(selectedSeat) : null

  const navigate = (target: View) => {
    setView(target)
    setMobileNav(false)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const openMovie = (movie: Movie) => {
    setActiveMovie(movie)
    setView("details")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const startBooking = (movie = activeMovie) => {
    setActiveMovie(movie)
    setActiveCategory("Standard")
    setSelectedSeat(null)
    navigate("booking")
  }

  const confirmBooking = useCallback(() => {
    if (!selectedSeat) {
      setNotice("Choose an available seat to continue.")
      return
    }
    if (reservedSeats.has(selectedSeat)) {
      setSelectedSeat(null)
      setNotice("That seat was just reserved. Please choose another seat.")
      return
    }
    const category = getSeatCategory(selectedSeat)
    const moviePrice = getMoviePrice(activeMovie)
    const booking: Booking = {
      id: nextId,
      movieId: activeMovie.id,
      movieTitle: activeMovie.title,
      genre: activeMovie.genre,
      duration: activeMovie.duration,
      basePrice: activeMovie.basePrice,
      markup: getMarkup(activeMovie),
      moviePrice,
      seat: selectedSeat,
      category: category.name,
      seatPrice: category.extra,
      total: moviePrice + category.extra,
      status: "Active",
      createdAt: new Date().toISOString(),
    }
    setBookings((existing) => [booking, ...existing])
    setNextId((id) => id + 1)
    setTicketBooking(booking)
    setView("ticket")
    window.scrollTo({ top: 0, behavior: "smooth" })
    setNotice(`Your ticket is confirmed — booking #${booking.id}.`)
  }, [activeMovie, nextId, reservedSeats, selectedSeat])

  const showTicket = (booking: Booking) => {
    setTicketBooking(booking)
    navigate("ticket")
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="site-header">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 md:px-10">
          <button className="brand-lockup" onClick={() => navigate("home")} aria-label="Smart Cinema home">
            <span className="brand-mark"><Clapperboard size={19} strokeWidth={2.2} /></span>
            <span className="brand-name">smart<span>cinema</span></span>
          </button>
          <nav className={`primary-nav ${mobileNav ? "nav-open" : ""}`} aria-label="Main navigation">
            <NavLink active={view === "home"} onClick={() => navigate("home")}>Home</NavLink>
            <NavLink active={view === "movies" || view === "details" || view === "booking"} onClick={() => navigate("movies")}>Movies</NavLink>
            <NavLink active={view === "bookings" || view === "ticket"} onClick={() => navigate("bookings")}>My bookings{bookings.length > 0 && <span className="nav-count">{bookings.length}</span>}</NavLink>
            <NavLink active={view === "overview"} onClick={() => navigate("overview")}>Overview</NavLink>
          </nav>
          <div className="header-actions">
            <button className="header-book" onClick={() => navigate("movies")}>Book a ticket <ArrowUpRight size={15} /></button>
            <button className="mobile-menu" onClick={() => setMobileNav((open) => !open)} aria-label={mobileNav ? "Close menu" : "Open menu"}>{mobileNav ? <X /> : <Menu />}</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 pb-16 md:px-10">
        {view === "home" && <HomeView movies={movies} onOpenMovie={openMovie} onExplore={() => navigate("movies")} onBook={() => startBooking(featured)} />}
        {view === "movies" && <CatalogView movies={visibleMovies} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} onOpenMovie={openMovie} onBook={(movie) => startBooking(movie)} />}
        {view === "details" && <DetailsView movie={activeMovie} onBack={() => navigate("movies")} onBook={() => startBooking(activeMovie)} />}
        {view === "booking" && <BookingView movie={activeMovie} activeCategory={activeCategory} setActiveCategory={(category) => { setActiveCategory(category); setSelectedSeat(null) }} currentCategory={currentCategory} reservedSeats={reservedSeats} selectedSeat={selectedSeat} setSelectedSeat={setSelectedSeat} onConfirm={confirmBooking} onBack={() => navigate("details")} />}
        {view === "ticket" && ticketBooking && <TicketView booking={ticketBooking} onBack={() => navigate("bookings")} onBrowse={() => navigate("movies")} />}
        {view === "bookings" && <BookingsView bookings={bookings} onTicket={showTicket} onBrowse={() => navigate("movies")} />}
        {view === "overview" && <OverviewView bookingCount={bookings.length} reservedCount={reservedSeats.size} availableCount={availableCount} revenue={revenue} bookings={bookings} onTicket={showTicket} />}
      </main>

      <footer className="site-footer">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5 px-5 py-8 md:flex-row md:items-center md:justify-between md:px-10">
          <div className="flex items-center gap-3"><span className="brand-mark small"><Clapperboard size={15} /></span><span className="brand-name footer-brand">smart<span>cinema</span></span></div>
          <p>One hall. 35 seats. Your next favorite story.</p>
          <button className="footer-location" onClick={() => setNotice("You’re viewing the Carrefour cinema hall.")}><MapPin size={14} /> Carrefour Cinema Hall</button>
        </div>
      </footer>
      {notice && <div className="toast-message" role="status"><span className="toast-icon"><Check size={15} /></span>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </div>
  )
}

function NavLink({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return <button onClick={onClick} className={`nav-link ${active ? "nav-active" : ""}`}>{children}</button>
}

function HomeView({ movies: allMovies, onOpenMovie, onExplore, onBook }: { movies: Movie[]; onOpenMovie: (movie: Movie) => void; onExplore: () => void; onBook: () => void }) {
  return <div className="home-content">
    <section className="hero-stage">
      <Image src="/cinema-hero.png" alt="A lone figure looks out over a cinematic city at night" fill priority sizes="(max-width: 768px) 100vw, 1400px" className="hero-image" />
      <div className="hero-shade" />
      <div className="hero-copy">
        <div className="eyebrow"><span className="live-dot" /> THE BIG SCREEN IS CALLING</div>
        <h1>Your next movie<br />experience <em>starts here.</em></h1>
        <p>Find your seat, settle in, and let the story take over.</p>
        <div className="hero-buttons"><button className="button-primary" onClick={onExplore}>Explore movies <ArrowRight size={16} /></button><button className="button-quiet" onClick={onBook}><Ticket size={16} /> Book featured film</button></div>
      </div>
      <div className="hero-caption"><span>TONIGHT AT CARREFOUR</span><span>01 / 10 <ArrowDown size={13} /></span></div>
      <button className="hero-feature" onClick={() => onOpenMovie(featured)}><span className="hero-feature-overline">NOW SHOWING</span><strong>{featured.title}</strong><span>{featured.genre} <b>·</b> {featured.duration}</span><span className="feature-arrow"><ArrowUpRight size={16} /></span></button>
    </section>

    <section className="section-block featured-block">
      <SectionHeading kicker="THE CURRENT LINEUP" title="Stories worth the big screen." action="See all movies" onAction={onExplore} />
      <div className="movie-rail">{allMovies.slice(0, 5).map((movie, index) => <MovieCard key={movie.id} movie={movie} index={index} onClick={() => onOpenMovie(movie)} />)}</div>
    </section>

    <section className="experience-strip">
      <div className="experience-intro"><span className="eyebrow">MAKE IT YOURS</span><h2>Every seat has<br />a <em>story.</em></h2><p>Choose how you want to experience the film in our one and only hall.</p></div>
      <div className="experience-types">{seatCategories.map((category, index) => <div className={`experience-item experience-${category.name.toLowerCase()}`} key={category.name}><span className="experience-number">0{index + 1}</span><div><h3>{category.name}</h3><p>{category.description}</p></div><span className="experience-price">{category.extra === 0 ? "Included" : `+$${category.extra}`}</span></div>)}</div>
    </section>
    <div className="hall-note"><span className="hall-icon"><Film size={17} /></span><span><strong>One house, one big screen.</strong><small>All screenings take place at the Carrefour cinema hall · 35 seats total</small></span><span className="hall-note-mark">CARREFOUR</span></div>
  </div>
}

function CatalogView({ movies: results, filter, setFilter, query, setQuery, onOpenMovie, onBook }: { movies: Movie[]; filter: Genre; setFilter: (genre: Genre) => void; query: string; setQuery: (query: string) => void; onOpenMovie: (movie: Movie) => void; onBook: (movie: Movie) => void }) {
  return <section className="catalog-page">
    <div className="page-intro"><button className="back-link" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><Clapperboard size={14} /> THE CARREFOUR LINEUP</button><div className="catalog-title-row"><div><h1>Find your <em>next story.</em></h1><p>Ten films. One screen. Find the one that stays with you.</p></div><div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search films..." aria-label="Search movies by title" /><kbd>⌘ K</kbd></div></div></div>
    <div className="filter-bar" role="group" aria-label="Filter films by genre">{genres.map((genre) => <button key={genre} onClick={() => setFilter(genre)} className={`filter-chip ${filter === genre ? "filter-selected" : ""}`}>{genre}{genre === "All films" && <span>{movies.length}</span>}</button>)}</div>
    {results.length ? <div className="catalog-grid">{results.map((movie, index) => <MovieCard key={movie.id} movie={movie} index={index} onClick={() => onOpenMovie(movie)} onBook={() => onBook(movie)} />)}</div> : <div className="empty-state"><span className="empty-icon"><Search /></span><h3>No films found</h3><p>Try another title or choose a different genre.</p><button className="button-secondary" onClick={() => { setFilter("All films"); setQuery("") }}>Clear filters</button></div>}
    <div className="catalog-footnote"><span>Showing {results.length} of {movies.length} films</span><span>All screenings · Carrefour Hall</span></div>
  </section>
}

function MovieCard({ movie, index, onClick, onBook }: { movie: Movie; index: number; onClick: () => void; onBook?: () => void }) {
  return <article className="movie-card" style={{ animationDelay: `${index * 45}ms` }}>
    <button className="poster-wrap" onClick={onClick} aria-label={`View ${movie.title} details`}><Image src={movie.image} alt={`${movie.title} cinematic still`} fill sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 230px" className="poster-image" /><span className="poster-vignette" /><span className="poster-open"><ArrowUpRight size={16} /></span><span className="poster-genre">{movie.genre}</span><span className="poster-title">{movie.title}</span></button>
    <div className="movie-card-info"><button className="movie-title-button" onClick={onClick}>{movie.title}</button><div className="movie-meta"><span>{movie.duration}</span><span className="meta-divider">·</span><span>{movie.genre}</span></div><div className="movie-price-line"><span>From <strong>{money(getMoviePrice(movie))}</strong></span>{onBook && <button onClick={onBook} className="quick-book" aria-label={`Book ${movie.title}`}><Plus size={16} /></button>}</div></div>
  </article>
}

function SectionHeading({ kicker, title, action, onAction }: { kicker: string; title: string; action: string; onAction: () => void }) {
  return <div className="section-heading"><div><span className="eyebrow">{kicker}</span><h2>{title}</h2></div><button className="text-link" onClick={onAction}>{action}<ArrowRight size={15} /></button></div>
}

function DetailsView({ movie, onBack, onBook }: { movie: Movie; onBack: () => void; onBook: () => void }) {
  const price = getMoviePrice(movie)
  const markup = getMarkup(movie)
  return <section className="details-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15} /> BACK TO MOVIES</button>
    <div className="details-hero"><Image src={movie.image} alt={`${movie.title} cinematic backdrop`} fill sizes="100vw" className="details-image" /><div className="details-shade" /><div className="details-content"><div className="eyebrow"><span className="live-dot" /> NOW SHOWING AT CARREFOUR</div><h1>{movie.title}</h1><p className="details-tagline">{movie.tagline}</p><div className="details-badges"><span>{movie.genre}</span><span><Clock3 size={14} /> {movie.duration}</span><span><MapPin size={14} /> Carrefour Hall</span></div><button className="button-primary" onClick={onBook}>Book your ticket <ArrowRight size={16} /></button></div></div>
    <div className="details-lower"><div className="synopsis"><span className="eyebrow">THE STORY</span><h2>A night at the movies.</h2><p>{movie.synopsis}</p><div className="film-facts"><div><small>GENRE</small><strong>{movie.genre}</strong></div><div><small>RUNTIME</small><strong>{movie.duration}</strong></div><div><small>VENUE</small><strong>Carrefour</strong></div></div></div><PriceBreakdown movie={movie} price={price} markup={markup} /></div>
  </section>
}

function PriceBreakdown({ movie, price, markup }: { movie: Movie; price: number; markup: number }) {
  return <aside className="price-card"><div className="eyebrow">PRICE BREAKDOWN</div><h3>Your ticket, itemized.</h3><div className="price-row"><span>Base movie price</span><strong>{money(movie.basePrice)}</strong></div><div className="price-row"><span>Genre markup <i>{(markup * 100).toFixed(markup === 0.005 ? 1 : 0)}%</i></span><strong>+{money(movie.basePrice * markup)}</strong></div><div className="price-total"><span>Movie price</span><strong>{money(price)}</strong></div><p className="price-caption">Seat category is added at checkout.</p></aside>
}

function BookingView({ movie, activeCategory, setActiveCategory, currentCategory, reservedSeats, selectedSeat, setSelectedSeat, onConfirm, onBack }: { movie: Movie; activeCategory: SeatCategory; setActiveCategory: (category: SeatCategory) => void; currentCategory: (typeof seatCategories)[number]; reservedSeats: Set<number>; selectedSeat: number | null; setSelectedSeat: (seat: number | null) => void; onConfirm: () => void; onBack: () => void }) {
  const [step, setStep] = useState(1)
  const categoryChanged = (category: SeatCategory) => { setActiveCategory(category); setStep(2) }
  const categorySeats = Array.from({ length: currentCategory.end - currentCategory.start + 1 }, (_, index) => currentCategory.start + index)
  const selectedCategory = selectedSeat ? getSeatCategory(selectedSeat) : currentCategory
  const total = getMoviePrice(movie) + (selectedSeat ? getSeatCategory(selectedSeat).extra : currentCategory.extra)
  return <section className="booking-page">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15} /> BACK TO FILM</button>
    <div className="booking-heading"><div><span className="eyebrow">CARREFOUR CINEMA HALL</span><h1>Make it a <em>movie night.</em></h1><p>Choose your seat. We’ll save the best part for the screen.</p></div><div className="booking-film-chip"><Image src={movie.image} alt="" width={45} height={64} /><span><strong>{movie.title}</strong><small>{movie.genre} · {movie.duration}</small></span></div></div>
    <div className="progress-track">{[{ label: "Choose experience", n: 1 }, { label: "Pick your seat", n: 2 }, { label: "Confirm", n: 3 }].map(({ label, n }) => <div key={n} className={`progress-step ${step >= n ? "progress-active" : ""}`}><span>{step > n ? <Check size={13} /> : `0${n}`}</span><b>{label}</b></div>)}</div>
    <div className="booking-layout"><div className="seat-panel"><div className="seat-panel-top"><div><span className="eyebrow">THE SEATING PLAN</span><h2>Find your seat.</h2></div><span className="seat-count"><span /> {35 - reservedSeats.size} seats available</span></div>
      <div className="category-picker" role="group" aria-label="Choose a seat category">{seatCategories.map((category) => <button key={category.name} onClick={() => categoryChanged(category.name)} className={`category-option ${activeCategory === category.name ? "category-current" : ""}`}><span className={`category-swatch swatch-${category.name.toLowerCase()}`}><Armchair size={16} /></span><span className="category-text"><strong>{category.name}</strong><small>{category.start}–{category.end} · {category.extra === 0 ? "Included" : `+$${category.extra}`}</small></span><span className="category-radio">{activeCategory === category.name && <span />}</span></button>)}</div>
      <div className="screen-area"><span>THE SCREEN</span><div className="screen-glow" /></div>
      <div className={`seat-grid seat-grid-${activeCategory.toLowerCase()}`} aria-label={`${activeCategory} seats`}>
        {categorySeats.map((seat) => { const reserved = reservedSeats.has(seat); const chosen = selectedSeat === seat; return <button key={seat} type="button" disabled={reserved} onClick={() => { setSelectedSeat(chosen ? null : seat); setStep(2) }} className={`seat-button seat-${activeCategory.toLowerCase()} ${reserved ? "seat-reserved" : ""} ${chosen ? "seat-selected" : ""}`} aria-label={`Seat ${seat}, ${reserved ? "reserved" : chosen ? "selected" : `${activeCategory}, available`}`} aria-pressed={chosen}>{reserved ? <X size={11} /> : seat}</button> })}
      </div>
      <div className="seat-map-caption"><span>BACK OF HALL</span><span>FRONT ROW <ArrowUpRight size={12} /></span></div>
      <div className="seat-legend"><span><i className="legend-available" /> Available</span><span><i className="legend-selected" /> Selected</span><span><i className="legend-reserved" /> Reserved</span></div>
    </div>
    <aside className="booking-summary"><span className="eyebrow">YOUR BOOKING</span><h2>All set for the show?</h2><div className="summary-movie"><Image src={movie.image} alt="" width={56} height={78} /><div><strong>{movie.title}</strong><span>{movie.genre} · {movie.duration}</span><span>Carrefour Cinema Hall</span></div></div>
      <div className="summary-divider" /><div className="summary-line"><span>Movie price</span><strong>{money(getMoviePrice(movie))}</strong></div><div className="summary-line"><span>{selectedSeat ? `${selectedCategory.name} seat · #${selectedSeat}` : `${currentCategory.name} seat`}</span><strong>+{money(selectedSeat ? selectedCategory.extra : currentCategory.extra)}</strong></div><div className="summary-divider" /><div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div><button className="button-primary summary-button" onClick={() => { if (!selectedSeat) { setStep(2); return } setStep(3); onConfirm() }} disabled={!selectedSeat}>Confirm booking <ArrowRight size={16} /></button><p className="summary-safe"><TicketCheck size={14} /> No payment required for this prototype</p><div className="summary-hint">{selectedSeat ? `Seat ${selectedSeat} is yours to confirm.` : `Choose a ${activeCategory.toLowerCase()} seat to continue.`}</div>
    </aside></div>
  </section>
}

function BookingsView({ bookings, onTicket, onBrowse }: { bookings: Booking[]; onTicket: (booking: Booking) => void; onBrowse: () => void }) {
  return <section className="bookings-page"><div className="page-intro"><span className="eyebrow">YOUR CINEMA MOMENTS</span><h1>My <em>bookings.</em></h1><p>Your tickets, all in one place.</p></div>
    {bookings.length === 0 ? <div className="empty-state bookings-empty"><span className="empty-icon"><Ticket size={24} /></span><h3>No bookings just yet.</h3><p>Choose a film and your ticket will be waiting here.</p><button className="button-primary" onClick={onBrowse}>Explore the lineup <ArrowRight size={16} /></button></div> : <div className="booking-list">{bookings.map((booking) => <article className="booking-row" key={booking.id}><div className="booking-poster"><Image src={movies.find((movie) => movie.id === booking.movieId)?.image ?? movies[0].image} alt="" fill sizes="70px" /></div><div className="booking-main"><span className="booking-id">BOOKING #{booking.id}</span><h3>{booking.movieTitle}</h3><div className="booking-meta"><span>{booking.genre}</span><i /> <span>Seat {booking.seat} · {booking.category}</span></div></div><div className="booking-status"><span className="status-dot" />{booking.status}</div><div className="booking-total"><small>TOTAL PAID</small><strong>{money(booking.total)}</strong></div><button className="ticket-action" onClick={() => onTicket(booking)}>View ticket <ArrowUpRight size={15} /></button></article>)}</div>}
  </section>
}

function TicketView({ booking, onBack, onBrowse }: { booking: Booking; onBack: () => void; onBrowse: () => void }) {
  return <section className="ticket-page"><button className="back-link" onClick={onBack}><ArrowLeft size={15} /> MY BOOKINGS</button><div className="ticket-success"><span className="success-ring"><Check size={20} /></span><div><span className="eyebrow">YOU’RE ON THE LIST</span><h1>Your night is <em>booked.</em></h1><p>We’ll keep your seat warm. See you at Carrefour.</p></div></div>
    <div className="ticket-card"><div className="ticket-main"><div className="ticket-brand"><span className="brand-mark small"><Clapperboard size={15} /></span><span className="brand-name ticket-brand-name">smart<span>cinema</span></span><span className="ticket-status"><i /> {booking.status}</span></div><div className="ticket-film"><div className="ticket-poster"><Image src={movies.find((movie) => movie.id === booking.movieId)?.image ?? movies[0].image} alt={`${booking.movieTitle} still`} fill sizes="130px" /></div><div className="ticket-film-info"><span className="eyebrow">ADMIT ONE · CARREFOUR</span><h2>{booking.movieTitle}</h2><p>{booking.genre} <i /> {booking.duration}</p><div className="ticket-seat-large"><span>SEAT</span><strong>{booking.seat.toString().padStart(2, "0")}</strong><small>{booking.category}</small></div></div></div><div className="ticket-details"><div><small>BOOKING ID</small><strong>SC-{booking.id.toString().padStart(5, "0")}</strong></div><div><small>HALL</small><strong>Carrefour</strong></div><div><small>STATUS</small><strong>{booking.status}</strong></div></div></div><div className="ticket-stub"><div className="stub-notch notch-top" /><div className="demo-qr" aria-label="Demo QR-style visual"><span /><span /><span /><span /><i /><b>DEMO</b></div><div className="stub-number">TICKET <strong>#{booking.id.toString().padStart(5, "0")}</strong></div><div className="stub-price"><small>TOTAL</small><strong>{money(booking.total)}</strong></div><div className="stub-notice">DEMO QR<br />NOT VALID FOR SCANNING</div><div className="stub-notch notch-bottom" /></div><div className="ticket-price-strip"><span>Movie {money(booking.moviePrice)}</span><i /><span>{booking.category} +{money(booking.seatPrice)}</span><strong>{money(booking.total)}</strong></div></div>
    <div className="ticket-actions"><button className="button-secondary" onClick={() => window.print()}><Printer size={16} /> Print ticket</button><button className="button-primary" onClick={onBrowse}>Explore more films <ArrowRight size={16} /></button></div><div className="status-note"><strong>Prototype ticket statuses:</strong> Active, Cancelled, and Used are defined by the source project. Only Active is assigned here; cancellation and validation flows are not implemented.</div>
  </section>
}

function OverviewView({ bookingCount, reservedCount, availableCount, revenue, bookings, onTicket }: { bookingCount: number; reservedCount: number; availableCount: number; revenue: number; bookings: Booking[]; onTicket: (booking: Booking) => void }) {
  const occupancy = Math.round((reservedCount / 35) * 100)
  return <section className="overview-page"><div className="page-intro"><span className="eyebrow">CARREFOUR · LIVE SNAPSHOT</span><h1>The house, <em>at a glance.</em></h1><p>A live look at your cinema prototype’s current session.</p></div><div className="stat-grid"><StatCard label="FILMS IN THE LINEUP" value={movies.length.toString().padStart(2, "0")} note="Across five genres" icon={<Film size={17} />} /><StatCard label="SEATS AVAILABLE" value={availableCount.toString().padStart(2, "0")} note="of 35 in Carrefour Hall" icon={<Armchair size={17} />} /><StatCard label="ACTIVE BOOKINGS" value={bookingCount.toString().padStart(2, "0")} note={`${reservedCount} seat${reservedCount === 1 ? "" : "s"} reserved`} icon={<TicketCheck size={17} />} /><StatCard label="BOOKING REVENUE" value={money(revenue)} note="Prototype session total" icon={<LayoutDashboard size={17} />} /></div><div className="overview-lower"><div className="occupancy-card"><div className="overview-card-heading"><div><span className="eyebrow">THE CARREFOUR HALL</span><h2>Seat occupancy.</h2></div><span className="occupancy-percent">{occupancy}%</span></div><div className="occupancy-track"><span style={{ width: `${occupancy}%` }} /></div><div className="occupancy-legend"><span><i className="legend-available" /> Available <b>{availableCount}</b></span><span><i className="legend-selected" /> Reserved <b>{reservedCount}</b></span></div><div className="hall-categories">{seatCategories.map((category) => { const reserved = bookings.filter((booking) => booking.category === category.name).length; return <div key={category.name}><span className={`mini-swatch swatch-${category.name.toLowerCase()}`} /><span>{category.name}</span><strong>{category.end - category.start + 1 - reserved}<small> / {category.end - category.start + 1} available</small></strong></div> })}</div></div><div className="recent-card"><div className="overview-card-heading"><div><span className="eyebrow">JUST IN</span><h2>Latest bookings.</h2></div></div>{bookings.length ? <div className="recent-list">{bookings.slice(0, 4).map((booking) => <button key={booking.id} className="recent-row" onClick={() => onTicket(booking)}><span className="recent-seat">{booking.seat.toString().padStart(2, "0")}</span><span className="recent-text"><strong>{booking.movieTitle}</strong><small>Booking #{booking.id} · {booking.category}</small></span><strong className="recent-price">{money(booking.total)}</strong><ArrowUpRight size={14} /></button>)}</div> : <div className="recent-empty"><span><Ticket size={18} /></span><p>No bookings yet. Your first ticket will appear here.</p></div>}</div></div><p className="overview-disclaimer">All figures update from bookings created in this prototype session. No payment, cancellation, or check-in processing is connected.</p></section>
}

function StatCard({ label, value, note, icon }: { label: string; value: string; note: string; icon: React.ReactNode }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><i>{icon}</i></div><strong className="stat-value">{value}</strong><small>{note}</small></article>
}
