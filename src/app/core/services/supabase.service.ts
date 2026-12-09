import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Pedido } from '../models/pedido.model';

const CFG_KEY = 'roscones_supabase_cfg';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private http = inject(HttpClient);
  private cfg: { url: string; anonKey: string } | null = null;

  constructor() {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      try {
        this.cfg = JSON.parse(raw);
      } catch {}
    }
  }

  configurar(url: string, anonKey: string) {
    this.cfg = { url: url.replace(/\/+$/, ''), anonKey };
    localStorage.setItem(CFG_KEY, JSON.stringify(this.cfg));
  }

  desconectar() {
    this.cfg = null;
    localStorage.removeItem(CFG_KEY);
  }

  get configurado() { return !!this.cfg; }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'apikey': this.cfg!.anonKey,
      'Authorization': `Bearer ${this.cfg!.anonKey}`
    });
  }

  async listar(): Promise<Pedido[]> {
    if (!this.cfg) return [];
    try {
      const filas = await firstValueFrom(this.http.get<any[]>(`${this.cfg.url}/rest/v1/pedidos_roscones?select=*`, { headers: this.headers() }));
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
    if (!this.cfg) return false;
    try {
      await firstValueFrom(this.http.post(
        `${this.cfg.url}/rest/v1/pedidos_roscones?on_conflict=id`,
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
    if (!this.cfg) return false;
    try {
      await firstValueFrom(this.http.delete(`${this.cfg.url}/rest/v1/pedidos_roscones?id=eq.${encodeURIComponent(id)}`, { headers: this.headers() }));
      return true;
    } catch (error) {
      console.error('Error borrando en Supabase:', error);
      return false;
    }
  }
}
