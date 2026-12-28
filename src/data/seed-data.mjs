const drink = "Incluye bebida disponible en el momento";

export const seedCatalog = [
  {
    id: "a1000000-0000-4000-8000-000000000001",
    name: "Lomos",
    slug: "lomos",
    subcategories: [
      {
        id: "b1000000-0000-4000-8000-000000000001",
        name: "Lomos de Carne",
        products: [
          { id: "c1000000-0000-4000-8000-000000000001", name: "Lomo de medio metro con papas", price: 16000 },
          { id: "c1000000-0000-4000-8000-000000000002", name: "Lomo de medio metro sin papas", price: 14000 },
          { id: "c1000000-0000-4000-8000-000000000003", name: "Lomo chico con papas", price: 10000 },
          { id: "c1000000-0000-4000-8000-000000000004", name: "Lomo chico sin papas", price: 8000 },
        ],
      },
      {
        id: "b1000000-0000-4000-8000-000000000002",
        name: "Lomos de Pollo",
        products: [
          { id: "c1000000-0000-4000-8000-000000000005", name: "Lomo de medio metro con papas", price: 13000 },
          { id: "c1000000-0000-4000-8000-000000000006", name: "Lomo de medio metro sin papas", price: 11000 },
        ],
      },
    ],
  },
  {
    id: "a1000000-0000-4000-8000-000000000002",
    name: "Hamburguesas",
    slug: "hamburguesas",
    subcategories: [
      {
        id: "b1000000-0000-4000-8000-000000000003",
        name: "Hamburguesas de Carne",
        products: [
          { id: "c1000000-0000-4000-8000-000000000007", name: "Chica sin papas", price: 3500 },
          { id: "c1000000-0000-4000-8000-000000000008", name: "Chica con papas", price: 5000 },
          { id: "c1000000-0000-4000-8000-000000000009", name: "Medio metro sin papas", price: 10000 },
          { id: "c1000000-0000-4000-8000-000000000010", name: "Medio metro con papas", price: 12000 },
        ],
      },
      {
        id: "b1000000-0000-4000-8000-000000000004",
        name: "Mega Hamburguesa",
        products: [
          { id: "c1000000-0000-4000-8000-000000000011", name: "Sin papas", price: 15500 },
          {
            id: "c1000000-0000-4000-8000-000000000012",
            name: "Con papas",
            price: 17500,
            includesDrink: true,
            drinkLabel: drink,
          },
        ],
      },
      {
        id: "b1000000-0000-4000-8000-000000000005",
        name: "Promos de Hamburguesas",
        products: [
          { id: "c1000000-0000-4000-8000-000000000013", name: "3 sin papas", price: 10500, isPromo: true },
          { id: "c1000000-0000-4000-8000-000000000014", name: "4 sin papas", price: 13000, isPromo: true },
          {
            id: "c1000000-0000-4000-8000-000000000015",
            name: "4 con papas",
            price: 15000,
            isPromo: true,
            includesDrink: true,
            drinkLabel: drink,
          },
        ],
      },
    ],
  },
  {
    id: "a1000000-0000-4000-8000-000000000003",
    name: "Pizzas",
    slug: "pizzas",
    subcategories: [
      {
        id: "b1000000-0000-4000-8000-000000000006",
        name: "Pizzas (Variedades Individuales)",
        products: [
          { id: "c1000000-0000-4000-8000-000000000016", name: "Común", price: 5000 },
          { id: "c1000000-0000-4000-8000-000000000017", name: "Paleta", price: 8000 },
          { id: "c1000000-0000-4000-8000-000000000018", name: "Doble queso", price: 8000 },
          { id: "c1000000-0000-4000-8000-000000000019", name: "Choclo", price: 9000 },
          { id: "c1000000-0000-4000-8000-000000000020", name: "Calabresa", price: 9000 },
          { id: "c1000000-0000-4000-8000-000000000021", name: "Fugazzeta", price: 9000 },
          { id: "c1000000-0000-4000-8000-000000000022", name: "Atún", price: 9000 },
          { id: "c1000000-0000-4000-8000-000000000023", name: "Argentina", price: 13000 },
        ],
      },
      {
        id: "b1000000-0000-4000-8000-000000000007",
        name: "Promos de Pizza",
        note: "Solo pizzas comunes. Incluye bebida de regalo, sujeta a disponibilidad en el momento.",
        products: [
          {
            id: "c1000000-0000-4000-8000-000000000024",
            name: "3 pizzas comunes",
            price: 14000,
            isPromo: true,
            includesDrink: true,
            drinkLabel: drink,
          },
          {
            id: "c1000000-0000-4000-8000-000000000025",
            name: "4 pizzas comunes",
            price: 19000,
            isPromo: true,
            includesDrink: true,
            drinkLabel: drink,
          },
        ],
      },
    ],
  },
  {
    id: "a1000000-0000-4000-8000-000000000004",
    name: "Milanesas",
    slug: "milanesas",
    subcategories: [
      {
        id: "b1000000-0000-4000-8000-000000000008",
        name: "Milanesa Chica",
        products: [
          { id: "c1000000-0000-4000-8000-000000000026", name: "Con papas", price: 9500 },
          { id: "c1000000-0000-4000-8000-000000000027", name: "Sin papas", price: 7500 },
        ],
      },
      {
        id: "b1000000-0000-4000-8000-000000000009",
        name: "Milanesa de medio metro",
        products: [
          {
            id: "c1000000-0000-4000-8000-000000000028",
            name: "Milanesa de medio metro con papas",
            price: 15000,
            includesDrink: true,
            drinkLabel: "Incluye bebida pequeña disponible en el momento",
          },
          { id: "c1000000-0000-4000-8000-000000000029", name: "Milanesa de medio metro sin papas", price: 13000 },
        ],
      },
    ],
  },
];

