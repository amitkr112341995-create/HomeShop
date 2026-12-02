import { ProductCategory } from '../types';

import catAllImg from '../assets/images/logo_human_model_1796230797570.jpg';
import catKidsImg from '../assets/images/cat_kids_real_1796230797355.jpg';
import catMenImg from '../assets/images/cat_men_real_1796230797172.jpg';
import catWomenImg from '../assets/images/cat_women_real_1796230798356.jpg';
import catWinterImg from '../assets/images/cat_winter_shirt_real_1796232464212.jpg';
import catGroceryImg from '../assets/images/cat_grocery_real_1796232464085.jpg';
import catElectronicsImg from '../assets/images/cat_electronics_real_1796232465561.jpg';
import catMobileLaptopImg from '../assets/images/cat_mobile_laptop_real_1796230798293.jpg';
import catFashionImg from '../assets/images/banner_lifestyle_editorial_1796230798149.jpg';
import catArtificialImg from '../assets/images/cat_artificial_real_1796232464230.jpg';
import catJeansImg from '../assets/images/cat_jeans_real_1796232463304.jpg';
import catShirtImg from '../assets/images/cat_shirt_real_1796234015342.jpg';
import catNightWearImg from '../assets/images/cat_nightwear_real_1796234016090.jpg';
import catKurtiImg from '../assets/images/cat_kurti_real_1796234015905.jpg';
import catKitchenImg from '../assets/images/cat_kitchen_real_1796234016353.jpg';
import catEssentialsImg from '../assets/images/cat_essentials_real_1796234016883.jpg';
import catBeautyImg from '../assets/images/cat_beauty_real_1796232463532.jpg';

export const CATEGORY_PHOTO_MAP: Record<ProductCategory, string> = {
  All: catAllImg,
  Kids: catKidsImg,
  Men: catMenImg,
  Women: catWomenImg,
  Winter: catWinterImg,
  Grocery: catGroceryImg,
  Electronics: catElectronicsImg,
  'Mobile & Laptops': catMobileLaptopImg,
  Fashion: catFashionImg,
  Artificial: catArtificialImg,
  Jeans: catJeansImg,
  Shirt: catShirtImg,
  'Night Wear': catNightWearImg,
  Kurti: catKurtiImg,
  'Home & Kitchen': catKitchenImg,
  'Daily Essentials': catEssentialsImg,
  Beauty: catBeautyImg,
};

export const FALLBACK_CATEGORY_THUMB =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#0f214d"/></linearGradient></defs><rect width="120" height="120" rx="60" fill="url(#cbg)"/><circle cx="60" cy="60" r="30" fill="#ffffff" opacity="0.22"/><text x="60" y="68" text-anchor="middle" font-family="sans-serif" font-size="24" font-weight="800" fill="#ffffff">HS</text></svg>`
  );

export function getCategoryPhoto(category: ProductCategory): string {
  return CATEGORY_PHOTO_MAP[category] || catAllImg || FALLBACK_CATEGORY_THUMB;
}
