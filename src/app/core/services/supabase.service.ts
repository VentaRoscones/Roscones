import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Pedido } from '../models/pedido.model';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private http = inject(HttpClient);

  // >>> AQUÍ VA TU CONFIGURACIÓN FIJA <<<
  // Reemplaza esto con tu Project URL y tu Publishable Key completas
  private url = 'https://sopgjpbiktehkjmmeydb.supabase.co/rest/v1';
  private anonKey = 'sb_publishable_tbF0alVUbBOjoN3xybK3CA_Lxc_94zI';

  // Comprobamos que realmente hay datos configurados
  get configurado() {
    return this.url.includes('supabase.co') && this.anonKey.length > 20;
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'apikey': this.anonKey,
      'Authorization': `Bearer ${this.anonKey}`
    });
  }

  async listar(): Promise<Pedido[]> {
    if (!this.configurado) return [];
    try {
      const filas = await firstValueFrom(this.http.get<any[]>(`${this.url}/rest/v1/pedidos_roscones?select=*`, { headers: this.headers() }));
      return filas.map(f => ({
        id: String(f.id),
        nombre: f.nombre,
        contacto: f.contacto,
        tamano: f.tamano,
        relleno: f.relleno,
        precio: Number(f.precio),
        recogida: f.recogida,
        recogido: Boolean(f.recogido),
        creadoEn: Number(f.creado_en) || Date.now()
      }));
    } catch (error) {
      console.error('Error leyendo de Supabase:', error);
      return [];
    }
  }

  async upsert(p: Pedido): Promise<boolean> {
    if (!this.configurado) return false;
    try {
      await firstValueFrom(this.http.post(
        `${this.url}/rest/v1/pedidos_roscones?on_conflict=id`,
        [{
          id: p.id,
          nombre: p.nombre,
          contacto: p.contacto,
          tamano: p.tamano,
          relleno: p.relleno,
          precio: p.precio,
          recogida: p.recogida,
          recogido: p.recogido,
          creado_en: p.creadoEn
        }],
        { headers: this.headers().set('Prefer', 'resolution=merge-duplicates') }
      ));
      return true;
    } catch (error) {
      console.error('Error guardando en Supabase:', error);
      return false;
    }
  }

  async borrar(id: string): Promise<boolean> {
    if (!this.configurado) return false;
    try {
      await firstValueFrom(this.http.delete(`${this.url}/rest/v1/pedidos_roscones?id=eq.${encodeURIComponent(id)}`, { headers: this.headers() }));
      return true;
    } catch (error) {
      console.error('Error borrando en Supabase:', error);
      return false;
    }
  }
}
