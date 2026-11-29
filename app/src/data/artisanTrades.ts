import React from 'react';
import { 
  Hammer, 
  Cake, 
  Zap, 
  Wrench, 
  Scissors, 
  Paintbrush, 
  Flame, 
  Car, 
  UtensilsCrossed, 
  Briefcase,
  LucideIcon
} from 'lucide-react';
import { TradeCategory } from '../types';

export interface TradeDefinition {
  id: TradeCategory;
  name: string;
  description: string;
  icon: LucideIcon;
  popularSkills: string[];
}

export const ARTISAN_TRADES: TradeDefinition[] = [
  {
    id: 'carpenter',
    name: 'Carpentry & Woodwork',
    description: 'Custom furniture, roof framework, cabinet making, and woodwork installations.',
    icon: Hammer,
    popularSkills: ['Furniture Making', 'Cabinetry', 'Roof Trusses', 'Door Installation', 'Wood Polishing']
  },
  {
    id: 'electrician',
    name: 'Electrical Engineering',
    description: 'Wiring, conduit installation, solar setups, appliance repairs, and breaker systems.',
    icon: Zap,
    popularSkills: ['House Wiring', 'Solar Installation', 'Inverter Setup', 'Breaker Repair', 'Appliance Diagnostics']
  },
  {
    id: 'plumber',
    name: 'Plumbing & Pipefitting',
    description: 'Pipe repairs, drainage unclogging, bathroom fittings, water heaters, and boreholes.',
    icon: Wrench,
    popularSkills: ['Pipe Repairs', 'Drainage Clearing', 'Sanitary Fitting', 'Water Heater Setup', 'Borehole Servicing']
  },
  {
    id: 'tailor',
    name: 'Tailoring & Fashion',
    description: 'Bespoke native attire, suit tailoring, bridal wear, alterations, and pattern making.',
    icon: Scissors,
    popularSkills: ['Native Attire', 'Suit Tailoring', 'Alterations', 'Bridal Wear', 'Pattern Drafting']
  },
  {
    id: 'painter',
    name: 'Painting & Decoration',
    description: 'Interior and exterior house painting, screeding, wallpaper, and decorative finishes.',
    icon: Paintbrush,
    popularSkills: ['Wall Screeding', 'Interior Painting', 'Exterior Coating', 'Wallpaper Installation', 'Epoxy Flooring']
  },
  {
    id: 'welder',
    name: 'Welding & Fabrication',
    description: 'Security gates, burglar proofs, railings, tank stands, and structural metalwork.',
    icon: Flame,
    popularSkills: ['Security Gates', 'Burglar Bars', 'Tank Stands', 'Handrails', 'Arc Welding']
  },
  {
    id: 'mechanic',
    name: 'Auto Repair & Diagnostics',
    description: 'Vehicle maintenance, engine diagnostics, brake systems, suspension, and auto rewiring.',
    icon: Car,
    popularSkills: ['Engine Diagnostics', 'Brake Systems', 'Suspension Repair', 'Auto Electrician', 'Oil Servicing']
  },
  {
    id: 'baker',
    name: 'Baking & Confectionery',
    description: 'Celebration cakes, pastries, bread making, customized desserts, and snacks.',
    icon: Cake,
    popularSkills: ['Celebration Cakes', 'Pastry Making', 'Bespoke Desserts', 'Finger Foods', 'Fondant Modeling']
  },
  {
    id: 'caterer',
    name: 'Catering & Culinary Services',
    description: 'Event catering, traditional cuisine, corporate lunches, buffet setups, and drinks.',
    icon: UtensilsCrossed,
    popularSkills: ['Event Catering', 'Traditional Soups', 'Continental Dishes', 'Buffet Logistics', 'Food Packaging']
  },
  {
    id: 'other',
    name: 'Specialist & Other Trades',
    description: 'HVAC technicians, masonry, tiling, upholstery, dry cleaning, and general artisan trades.',
    icon: Briefcase,
    popularSkills: ['HVAC Servicing', 'Floor Tiling', 'Masonry', 'Upholstery', 'Dry Cleaning']
  }
];

export function getTradeDefinition(tradeId: string): TradeDefinition {
  const normalized = (tradeId || '').toLowerCase().trim();
  const trade = ARTISAN_TRADES.find(t => t.id === normalized);
  if (trade) return trade;

  return {
    id: 'other',
    name: tradeId ? tradeId.charAt(0).toUpperCase() + tradeId.slice(1) : 'Artisan Service',
    description: 'Professional service provider and skilled artisan.',
    icon: Briefcase,
    popularSkills: ['General Repairs', 'Maintenance']
  };
}
