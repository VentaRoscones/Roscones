import { Injectable } from '@angular/core';
import { Pedido } from '../models/pedido.model';

declare const emailjs: any;

// >>> CONFIGURA AQUÍ TU EMAILJS <<<
const EMAILJS_PUBLIC_KEY = '8Khkj1hFpi_s7foIP';
const EMAILJS_SERVICE_ID = 'service_roscones';
const EMAILJS_TEMPLATE_ID = 'template_q77wbdf';

@Injectable({ providedIn: 'root' })
export class EmailService {
  private inicializado = false;

  private init() {
    if (this.inicializado) return;
    // Comprobamos solo que emailjs exista (la librería esté cargada)
    if (typeof emailjs !== 'undefined') {
      emailjs.init(EMAILJS_PUBLIC_KEY);
      this.inicializado = true;
    }
  }

  async enviarPedido(p: Pedido, codigo: string): Promise<boolean> {
    this.init();
    if (!this.inicializado) {
      console.warn('EmailJS no configurado. El pedido se guarda pero no se envía.');
      return false;
    }
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        codigo,
        nombre: p.nombre,
        contacto: p.contacto,
        tamano: p.tamano,
        relleno: p.relleno,
        recogida: p.recogida,
        precio: new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(p.precio),
        fecha: new Date().toLocaleString('es-ES')
      });
      return true;
    } catch (err) {
      console.error('Error EmailJS:', err);
      return false;
    }
  }
}
