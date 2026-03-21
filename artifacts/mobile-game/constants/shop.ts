export interface ShopItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  cost: number;
  icon: string;
  color: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: "afterburner",
    name: "Afterburner",
    tagline: "One extra burst per flight",
    description:
      "Tap the BOOST button mid-air for an instant maximum-power upward thrust — as if you ejected at full power all over again.",
    cost: 200,
    icon: "flame",
    color: "#FF6B35",
  },
];
