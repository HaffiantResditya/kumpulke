import { GoalCategory } from '../types/goal';

export interface CategoryItem {
  id: GoalCategory;
  name: string;
  iconName: string;
  color: string;
  bgColor: string;
}

export const CATEGORIES: CategoryItem[] = [
  {
    id: 'Gadget',
    name: 'Gadget & Gaming',
    iconName: 'Gamepad2',
    color: '#059669',
    bgColor: '#ECFDF5',
  },
  {
    id: 'Otomotif',
    name: 'Otomotif',
    iconName: 'Car',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
  {
    id: 'Liburan',
    name: 'Liburan & Travel',
    iconName: 'Plane',
    color: '#EA580C',
    bgColor: '#FFF7ED',
  },
  {
    id: 'Dana Darurat',
    name: 'Dana Darurat',
    iconName: 'ShieldAlert',
    color: '#DC2626',
    bgColor: '#FEF2F2',
  },
  {
    id: 'Elektronik',
    name: 'Elektronik & Kerja',
    iconName: 'Laptop',
    color: '#7C3AED',
    bgColor: '#F5F3FF',
  },
  {
    id: 'Lainnya',
    name: 'Lainnya',
    iconName: 'Sparkles',
    color: '#475569',
    bgColor: '#F8FAFC',
  },
];

