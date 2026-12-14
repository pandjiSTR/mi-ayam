import rawMenu from '@/data/menu.json';
import { parseMenuData, type MenuData } from '@/lib/schema';

export const menuData: MenuData = parseMenuData(rawMenu);
