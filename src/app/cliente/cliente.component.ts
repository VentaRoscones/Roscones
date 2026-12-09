import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PedidosService } from '../core/services/pedidos.service';
import { EmailService } from '../core/services/email.service';
import { SupabaseService } from '../core/services/supabase.service';
import { ToastComponent } from '../shared/toast/toast.component';
import { Pedido, PRECIOS_TAMANO, SUPLEMENTOS_RELLENO } from '../core/models/pedido.model';

@Component({
  selector: 'app-cliente',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastComponent],
  templateUrl: './cliente.component.html',
  styleUrls: ['./cliente.component.css']
})
export class ClienteComponent {
  private pedidosSvc = inject(PedidosService);
  private emailSvc = inject(EmailService);
  private sb = inject(SupabaseService);

  nombre = '';
  contacto = '';
  tamano: 'Pequeño' | 'Grande' = 'Grande';
  relleno = 'Nata';
  rellenoDetalle = '';

  // Nuevas variables para la fecha y hora
  fechaRecogida = '';
  horaRecogida = '';

  enviando = false;
  mostrarResguardo = signal(false);
  resguardo = signal<Pedido | null>(null);
  codigoResguardo = signal('');

  get precioBase() { return PRECIOS_TAMANO[this.tamano]; }
  get precioExtra() { return SUPLEMENTOS_RELLENO[this.relleno] ?? 0; }
  get precioTotal() { return this.precioBase + this.precioExtra; }
  get esPersonalizado() { return this.relleno === 'Personalizado'; }

  formatear(v: number) {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(v);
  }

  async enviar(toast: ToastComponent) {
    // Validaciones de campos vacíos
    if (!this.nombre || !this.contacto || !this.fechaRecogida || !this.horaRecogida) {
      toast.mostrar('Completa todos los campos, incluida la fecha y hora.', 'error');
      return;
    }

    // Validación extra de hora
    if (this.horaRecogida < '10:00' || this.horaRecogida > '21:00') {
      toast.mostrar('La hora debe estar entre las 10:00 y las 21:00.', 'error');
      return;
    }

    if (this.esPersonalizado && !this.rellenoDetalle) {
      toast.mostrar('Describe el relleno personalizado.', 'error');
      return;
    }

    this.enviando = true;
    try {
      const rellenoFinal = this.esPersonalizado ? this.rellenoDetalle : this.relleno;

      // Juntamos la fecha y la hora para guardarlo en la base de datos
      const recogidaFinal = `${this.fechaRecogida} a las ${this.horaRecogida}`;

      const id = 'ped_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const p: Pedido = {
        id,
        nombre: this.nombre.trim(),
        contacto: this.contacto.trim(),
        tamano: this.tamano,
        relleno: rellenoFinal,
        precio: this.precioTotal,
        recogida: recogidaFinal,
        recogido: false,
        creadoEn: Date.now()
      };

      const guardado = await this.sb.insertar(p);

      if (!guardado) {
        toast.mostrar(
          'No se pudo guardar el pedido en Supabase.',
          'error'
        );
        return;
      }

      this.pedidosSvc.agregar(p);
      await this.emailSvc.enviarPedido(p, id.slice(-5).toUpperCase());

      this.codigoResguardo.set(id.slice(-5).toUpperCase());
      this.resguardo.set(p);
      this.mostrarResguardo.set(true);
      toast.mostrar('¡Encargo registrado y enviado!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      this.enviando = false;
    }
  }

  reiniciar() {
    this.nombre = '';
    this.contacto = '';
    this.tamano = 'Grande';
    this.relleno = 'Nata';
    this.rellenoDetalle = '';
    this.fechaRecogida = '';
    this.horaRecogida = '';
    this.mostrarResguardo.set(false);
    this.resguardo.set(null);
  }
}
