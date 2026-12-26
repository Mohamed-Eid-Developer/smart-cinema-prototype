export const genres = ["All films", "Action", "Comedy", "Drama", "Horror", "Documentary"] as const
export type Genre = (typeof genres)[number]

export type Movie = {
  id: string
  title: string
  genre: Exclude<Genre, "All films">
  duration: string
  basePrice: number
  image: string
  tagline: string
  synopsis: string
}

export const movies: Movie[] = [
  { id: "dark-knight", title: "The Dark Knight", genre: "Comedy", duration: "2 hours", basePrice: 350.35, image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=800&q=85", tagline: "Some heroes wear a different face.", synopsis: "A city on the edge. One unlikely hero. A night that changes everything." },
  { id: "god-father", title: "The God Father", genre: "Action", duration: "3 hours", basePrice: 600, image: "/posters/godfather.png", tagline: "Every family has its secrets.", synopsis: "Power, loyalty, and the long shadow of a family legacy collide in this sweeping crime saga." },
  { id: "joker", title: "Joker", genre: "Drama", duration: "1.5 hours", basePrice: 270, image: "https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&w=800&q=85", tagline: "Put on a happy face.", synopsis: "One man's search for connection takes a startling turn in a city that has stopped listening." },
  { id: "john-wick", title: "John Wick", genre: "Action", duration: "1.15 hours", basePrice: 410, image: "/posters/john-wick.png", tagline: "Don't set him off.", synopsis: "A quiet life ends. A relentless pursuit begins. Experience every moment on the big screen." },
  { id: "spiderman", title: "Spiderman", genre: "Action", duration: "4 hours", basePrice: 900, image: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=800&q=85", tagline: "The city is in good hands.", synopsis: "A young hero learns that extraordinary power asks for extraordinary courage." },
  { id: "toy-story", title: "Toy Story", genre: "Documentary", duration: "2 hours", basePrice: 300, image: "/posters/toy-story.png", tagline: "The adventure begins when you leave the room.", synopsis: "A nostalgic look at friendship, growing up, and the secret life of childhood companions." },
  { id: "parasite", title: "Parasite", genre: "Horror", duration: "3.13 hours", basePrice: 180, image: "/posters/parasite.png", tagline: "A story that gets under your skin.", synopsis: "Two families, one house, and a secret that unravels everything they thought they knew." },
  { id: "breaking-bad", title: "Breaking Bad", genre: "Comedy", duration: "5 hours", basePrice: 1000, image: "/posters/breaking-bad.png", tagline: "A teacher steps into a new world.", synopsis: "An ordinary life takes an extraordinary detour in this tense story of choices and consequences." },
  { id: "prison-break", title: "Prison Break", genre: "Drama", duration: "1.20 hours", basePrice: 400, image: "/posters/prison-break.png", tagline: "Every second counts.", synopsis: "A daring plan and an unbreakable bond power this gripping escape story." },
  { id: "inception", title: "Inception", genre: "Documentary", duration: "1 hour", basePrice: 330, image: "/posters/inception.png", tagline: "The mind is the scene of the crime.", synopsis: "A layered journey through memory and perception where the line between real and imagined begins to blur." },
]

export const genreMarkup: Record<Movie["genre"], number> = {
  Action: 0.2,
  Comedy: 0.005,
  Horror: 0.3,
  Drama: 0,
  Documentary: 0,
}

export const seatCategories = [
  { name: "Standard", start: 1, end: 15, extra: 0, description: "The classic cinema experience" },
  { name: "VIP", start: 16, end: 25, extra: 50, description: "A little more room to unwind" },
  { name: "Premium", start: 26, end: 35, extra: 100, description: "Front-row comfort, elevated" },
] as const
export type SeatCategory = (typeof seatCategories)[number]["name"]
export type TicketStatus = "Active" | "Cancelled" | "Used"

export type Booking = {
  id: number
  movieId: string
  movieTitle: string
  genre: Movie["genre"]
  duration: string
  basePrice: number
  markup: number
  moviePrice: number
  seat: number
  category: SeatCategory
  seatPrice: number
  total: number
  status: TicketStatus
  createdAt: string
}

export const getSeatCategory = (seat: number) => seatCategories.find((category) => seat >= category.start && seat <= category.end)!
export const getMarkup = (movie: Movie) => genreMarkup[movie.genre]
export const getMoviePrice = (movie: Movie) => movie.basePrice + movie.basePrice * getMarkup(movie)
export const money = (value: number) => `$${value.toFixed(2)}`
