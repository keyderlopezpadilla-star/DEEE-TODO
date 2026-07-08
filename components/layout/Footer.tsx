'use client';

import Link from 'next/link';
import { MapPin, Phone, Clock, Mail, Globe, Lock } from 'lucide-react';
import { STORE_URL } from '@/lib/config';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="glass border-t border-white/10 mt-20">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div>
            <h2 className="text-3xl font-black tracking-tight mb-3">
              <span className="neon-outline neon-outline-sm neon-pink-tube">DEEE</span>
              <span className="neon-outline neon-outline-sm neon-cyan-tube"> TODO</span>
            </h2>
            <p className="neon-tagline uppercase text-white/90 font-semibold tracking-[0.15em] text-xs mb-3">
              Imprime, enviá crea y sorprende
            </p>
            <p className="text-gray-400 mb-4">
              No somos una copistería más, somos tu fábrica de ideas.
            </p>
            <div className="flex space-x-4">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 glass rounded-full hover:text-neon-cyan transition-colors"
                aria-label="Facebook"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 glass rounded-full hover:text-neon-cyan transition-colors"
                aria-label="Instagram"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 glass rounded-full hover:text-neon-cyan transition-colors"
                aria-label="TikTok"
              >
                <Globe size={20} />
              </a>
            </div>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-cyan">Contacto</h3>
            <ul className="space-y-3 text-gray-400">
              <li className="flex items-start space-x-2">
                <MapPin size={20} className="text-neon-pink flex-shrink-0 mt-1" />
                <span>
                  Carrer de la Muntanya, 11<br />
                  46680 Algemesí, Valencia
                </span>
              </li>
              <li className="flex items-center space-x-2">
                <Phone size={20} className="text-neon-pink flex-shrink-0" />
                <a href="tel:+34657666741" className="hover:text-neon-cyan transition-colors">
                  657 66 67 41
                </a>
              </li>
              <li className="flex items-center space-x-2">
                <Mail size={20} className="text-neon-pink flex-shrink-0" />
                <a href="mailto:info@deeetodo.com" className="hover:text-neon-cyan transition-colors">
                  info@deeetodo.com
                </a>
              </li>
            </ul>
          </div>

          {/* Business Hours */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-cyan">Horario</h3>
            <ul className="space-y-2 text-gray-400">
              <li className="flex items-center space-x-2">
                <Clock size={16} className="text-neon-pink flex-shrink-0" />
                <span className="font-medium">Lunes - Sábado</span>
              </li>
              <li className="pl-6">9:30 - 14:00</li>
              <li className="pl-6">17:00 - 20:00</li>
              <li className="flex items-center space-x-2 mt-3">
                <Clock size={16} className="text-neon-pink flex-shrink-0" />
                <span className="font-medium">Domingo</span>
              </li>
              <li className="pl-6">Cerrado</li>
              <li className="text-xs text-gray-500 mt-4 pl-6">
                * Los horarios pueden variar en festivos
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-neon-cyan">Enlaces</h3>
            <ul className="space-y-2 text-gray-400">
              <li>
                <a
                  href={STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-neon-cyan transition-colors"
                >
                  Tienda Online
                </a>
              </li>
              <li>
                <Link href="/servicios" className="hover:text-neon-cyan transition-colors">
                  Nuestros Servicios
                </Link>
              </li>
              <li>
                <Link href="/presupuesto" className="hover:text-neon-cyan transition-colors">
                  Solicitar Presupuesto
                </Link>
              </li>
              <li>
                <Link href="/cuenta" className="hover:text-neon-cyan transition-colors">
                  Mi Cuenta
                </Link>
              </li>
              <li>
                <Link href="/ayuda" className="hover:text-neon-cyan transition-colors">
                  Ayuda y Soporte
                </Link>
              </li>
              <li>
                <Link href="/admin" className="inline-flex items-center gap-1.5 hover:text-neon-pink transition-colors">
                  <Lock size={14} className="text-neon-pink" />
                  Administración
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-gray-400 text-sm">
            © {currentYear} DEEE TODO. Todos los derechos reservados.
          </p>
          <div className="flex space-x-6 text-sm text-gray-400">
            <Link href="/legal/privacidad" className="hover:text-neon-cyan transition-colors">
              Política de Privacidad
            </Link>
            <Link href="/legal/terminos" className="hover:text-neon-cyan transition-colors">
              Términos y Condiciones
            </Link>
            <Link href="/legal/aviso-legal" className="hover:text-neon-cyan transition-colors">
              Aviso Legal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
