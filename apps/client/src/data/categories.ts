export type Category = { id: string; name: string; type: string; icon: string; words: string[] }
export const categories: Category[] = [
  { id: 'classic', name: 'Classic', type: 'LOCATION', icon: '🗺️', words: ['Bank','Airplane','Submarine','Hospital','Space Station','Casino','Circus','University','Embassy','Pirate Ship','Police Station','Theater'] },
  { id: 'everyday', name: 'Everyday', type: 'LOCATION', icon: '☕', words: ['Supermarket','Gym','Cinema','Coffee Shop','Library','Laundromat','Barbershop','Airport','Hotel','Restaurant','Train Station','Office'] },
  { id: 'naija', name: 'Naija', type: 'LOCATION', icon: '🚌', words: ['Danfo bus','Suya spot','Balogun market','Third Mainland Bridge','Owambe party','Buka','Lekki Toll Gate','NYSC camp','Computer Village','National Theatre','Fuel station queue','Beach resort'] },
  { id: 'adventure', name: 'Adventure', type: 'LOCATION', icon: '🧭', words: ['Pirate ship','Castle','Safari','Volcano base','Haunted mansion','Jungle temple','Arctic research lab','Desert oasis','Underwater city','Mountain peak'] },
  { id: 'food', name: 'Food & Drinks', type: 'SECRET ITEM', icon: '🍲', words: ['Jollof rice','Pizza','Zobo','Suya','Pounded yam','Shawarma','Akara & Pap','Chapman','Pepper soup','Fried plantain','Puff-puff','Ice cream'] },
  { id: 'animals', name: 'Animals', type: 'SECRET ANIMAL', icon: '🦁', words: ['Lion','Goat','Parrot','Crocodile','Elephant','Chameleon','Eagle','Shark','Monkey','Tortoise','Peacock','Python'] },
  { id: 'movies', name: 'Movies & Shows', type: 'MOVIE / SHOW', icon: '🎬', words: ['Titanic','Nollywood classic','Squid Game','Black Panther','Wedding Party','Avengers','Inception','Money Heist','Lion King','Breaking Bad'] },
  { id: 'professions', name: 'Professions', type: 'PROFESSION', icon: '🧑‍🍳', words: ['Doctor','Pilot','Tailor','Chef','Mechanic','Lawyer','Firefighter','Photographer','Software Engineer','Architect','Judge','DJ'] },
  { id: 'sports', name: 'Sports', type: 'SPORT', icon: '⚽', words: ['Football','Boxing','Tennis','Basketball','Athletics','Swimming','Table Tennis','Formula 1','Golf','Wrestling'] },
  { id: 'objects', name: 'Objects', type: 'SECRET OBJECT', icon: '🕶️', words: ['Umbrella','Generator','Power bank','Wristwatch','Sunglasses','Suitcase','Microphone','Camera','Bicycle','Lantern'] },
]
