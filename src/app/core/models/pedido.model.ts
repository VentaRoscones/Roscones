export interface Pedido {
  id: string;
  nombre: string;
  contacto: string;
  tamano: 'Pequeño' | 'Grande';
  relleno: string;
  precio: number;
  recogida: string;
  recogido: boolean;
  creadoEn: number;
}

export const PRECIOS_TAMANO = { 'Pequeño': 15.00, 'Grande': 25.00 } as const;
export const SUPLEMENTOS_RELLENO: Record<string, number> = {
  'Sin relleno': 0,
  'Nata': 1.5,
  'Mousse Chocolate': 2.5,
  'Mousse Turrón': 2.5,
  'Mousse Pistacho': 5,
  'Personalizado': 0
};
export const RELLENOS_ESTANDAR = ['Sin relleno','Nata','Mousse Chocolate','Mousse Turrón','Mousse Pistacho'];
