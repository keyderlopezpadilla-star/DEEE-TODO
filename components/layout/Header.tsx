'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, User, Store } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { STORE_URL } from '@/lib/config';
import { useSession, signOut } from 'next-auth/react';

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const { data: session } = useSession();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigation = [
    { name: 'Inicio', href: '/', external: false },
    { name: 'Tienda', href: STORE_URL, external: true },
    { name: 'Envía tu copia', href: '/personalizar', external: false },
    { name: 'Servicios', href: '/servicios', external: false },
    { name: 'Presupuesto', href: '/presupuesto', external: false },
    { name: 'Contacto', href: '/contacto', external: false },
  ];

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        isScrolled ? 'glass py-3' : 'py-5'
      )}
    >
      <nav className="container mx-auto px-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2 group">
            <div className="relative">
              <h1 className="relative text-2xl md:text-3xl font-black tracking-tight">
                <span className="neon-outline neon-outline-sm neon-pink-tube">DEEE</span>
                <span className="neon-outline neon-outline-sm neon-cyan-tube"> TODO</span>
              </h1>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigation.map((item) =>
              item.external ? (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground hover:text-neon-cyan transition-colors duration-200 font-medium"
                >
                  {item.name}
                </a>
              ) : (
                <Link
                  key={item.name}
                  href={item.href}
                  className="text-foreground hover:text-neon-cyan transition-colors duration-200 font-medium"
                >
                  {item.name}
                </Link>
              )
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center space-x-4">
            {/* Botón directo a la tienda */}
            <a
              href={STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-neon-pink text-white text-sm font-semibold hover:bg-neon-pink/90 transition-all shadow-lg shadow-neon-pink/30"
            >
              <Store size={18} />
              Ir a la tienda
            </a>

            <div className="relative">
              {session ? (
                <>
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="p-2 hover:text-neon-cyan transition-colors flex items-center space-x-2"
                    aria-label="Cuenta"
                  >
                    <User size={20} />
                    <span className="hidden md:inline text-sm">{session.user.name}</span>
                  </button>

                  {showUserMenu && (
                    <div className="absolute right-0 mt-2 w-48 glass rounded-lg border border-white/10 py-2 z-50">
                      <Link
                        href="/cuenta"
                        className="block px-4 py-2 hover:bg-dark-lighter transition-colors"
                        onClick={() => setShowUserMenu(false)}
                      >
                        Mi Cuenta
                      </Link>
                      {session.user.role === 'admin' && (
                        <Link
                          href="/admin"
                          className="block px-4 py-2 hover:bg-dark-lighter transition-colors text-neon-pink"
                          onClick={() => setShowUserMenu(false)}
                        >
                          Panel Admin
                        </Link>
                      )}
                      <hr className="my-2 border-white/10" />
                      <button
                        onClick={() => {
                          signOut({ callbackUrl: '/' });
                          setShowUserMenu(false);
                        }}
                        className="block w-full text-left px-4 py-2 hover:bg-dark-lighter transition-colors text-red-400"
                      >
                        Cerrar Sesión
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <Link
                  href="/auth/login"
                  className="p-2 hover:text-neon-cyan transition-colors"
                  aria-label="Iniciar sesión"
                >
                  <User size={20} />
                </Link>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              className="md:hidden p-2 hover:text-neon-cyan transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Menú"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 glass rounded-lg p-4 space-y-3">
            {navigation.map((item) =>
              item.external ? (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block py-2 text-foreground hover:text-neon-cyan transition-colors duration-200 font-medium"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </a>
              ) : (
                <Link
                  key={item.name}
                  href={item.href}
                  className="block py-2 text-foreground hover:text-neon-cyan transition-colors duration-200 font-medium"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              )
            )}
            <a
              href={STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-neon-pink text-white font-semibold"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <Store size={18} />
              Ir a la tienda
            </a>
          </div>
        )}
      </nav>
    </header>
  );
}
