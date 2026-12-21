# Aurelia Residences

## Setup
    npx create-next-app@15 aurelia-residences --typescript --tailwind --app --src-dir --import-alias "@/*" --eslint --turbopack
    cd aurelia-residences
    npm install three @react-three/fiber @react-three/drei lucide-react
    npm install -D @types/three

Copy the `src/` folder from this zip over the generated one, then run `npm run dev`.

## Videos (public/assets/)
drone-overview-day.mp4, drone-overview-night.mp4, 1bhk-living.mp4, 2bhk-living.mp4,
3bhk-living.mp4, 3bhk-master-bedroom.mp4, 3bhk-balcony.mp4

## Before going live
Prices and availability in src/data/units.ts are made up. The booking form sends nothing.
