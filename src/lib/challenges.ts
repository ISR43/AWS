export type Challenge = {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  points: number;
  duration: string;
  impact: string;
  difficulty: string;
};

export const starterChallenges: Challenge[] = [
  {
    id: "sin-plastico",
    title: "Un día sin plástico",
    description: "Cambia los desechables por alternativas que puedas reutilizar.",
    category: "Hábitos",
    icon: "🛍️",
    points: 80,
    duration: "1 día",
    impact: "Hasta 5 plásticos menos",
    difficulty: "Fácil",
  },
  {
    id: "bici-al-trabajo",
    title: "Muévete diferente",
    description: "Haz un trayecto en bici o caminando en vez de usar el coche.",
    category: "Movilidad",
    icon: "🚲",
    points: 120,
    duration: "30 min",
    impact: "~2 kg de CO₂ evitados",
    difficulty: "Fácil",
  },
  {
    id: "ducha-corta",
    title: "Ducha en 5 minutos",
    description: "Ahorra agua y energía con una ducha consciente y cortita.",
    category: "En casa",
    icon: "🚿",
    points: 60,
    duration: "5 min",
    impact: "Hasta 40 L de agua",
    difficulty: "Fácil",
  },
  {
    id: "comida-vegetal",
    title: "Un plato más verde",
    description: "Prepara una comida deliciosa con ingredientes de origen vegetal.",
    category: "Alimentación",
    icon: "🥑",
    points: 100,
    duration: "1 comida",
    impact: "Huella más ligera",
    difficulty: "Medio",
  },
  {
    id: "mercado-local",
    title: "Compra de temporada",
    description: "Elige frutas y verduras de temporada en tu mercado local.",
    category: "Alimentación",
    icon: "🍊",
    points: 90,
    duration: "1 compra",
    impact: "Apoya a productores locales",
    difficulty: "Fácil",
  },
  {
    id: "planta-nativa",
    title: "Haz espacio para la naturaleza",
    description: "Planta una especie nativa y dale un hogar a los polinizadores.",
    category: "Naturaleza",
    icon: "🌱",
    points: 150,
    duration: "1 hora",
    impact: "Un refugio para polinizadores",
    difficulty: "Medio",
  },
];

export const categories = ["Todos", "Hábitos", "Movilidad", "En casa", "Alimentación", "Naturaleza"];
