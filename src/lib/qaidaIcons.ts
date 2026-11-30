import {
  Home,
  Landmark,
  Refrigerator,
  Bird,
  Grape,
  Droplet,
  TreePine,
  Flower2,
  Key,
  DoorOpen,
  Apple,
  BookOpen,
  Sun,
  Moon,
  Star,
  Fish,
  Cat,
  Dog,
  type LucideIcon,
} from 'lucide-react'

// icon_key -> lucide icon, for letter_word_pair items (PROJECT_SPEC.md §4.3/§6).
// Deliberately small and only grows as real vocabulary from the book needs
// it — QaidaItemDisplay falls back to showing the Arabic word alone when a
// key isn't here, which is a perfectly fine default, not an error state.
export const QAIDA_ICONS: Record<string, LucideIcon> = {
  home: Home,
  landmark: Landmark,
  fridge: Refrigerator,
  bird: Bird,
  grapes: Grape,
  water: Droplet,
  tree: TreePine,
  flower: Flower2,
  key: Key,
  door: DoorOpen,
  apple: Apple,
  book: BookOpen,
  sun: Sun,
  moon: Moon,
  star: Star,
  fish: Fish,
  cat: Cat,
  dog: Dog,
}
