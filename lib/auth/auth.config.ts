import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { compare } from 'bcryptjs';

/**
 * NextAuth Configuration
 * For production, connect to a real database (PostgreSQL, MongoDB, etc.)
 */

/**
 * Credenciales del administrador (CEO).
 *
 * Se configuran mediante variables de entorno para poder cambiarlas sin tocar
 * el código. Si no se definen, se usan las de demostración:
 *   Email:    admin@deeetodo.com
 *   Password: admin123
 *
 * Recomendado en producción definir en .env.local / Vercel:
 *   ADMIN_EMAIL, ADMIN_PASSWORD  (o ADMIN_PASSWORD_HASH con un hash bcrypt),
 *   ADMIN_NAME (opcional)
 */
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@deeetodo.com').toLowerCase().trim();
const ADMIN_NAME = process.env.ADMIN_NAME || 'Administración DEEE TODO';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '';

// Mock user database - Replace with real database in production
const users = [
  {
    id: '1',
    email: ADMIN_EMAIL,
    name: ADMIN_NAME,
    password: ADMIN_PASSWORD_HASH, // hash bcrypt opcional (producción)
    role: 'admin',
    discountPercentage: 0,
    demoPassword: ADMIN_PASSWORD, // password en claro (dev / fallback)
  },
  {
    id: '2',
    email: 'cliente@example.com',
    name: 'Cliente Ejemplo',
    password: '',
    role: 'customer',
    discountPercentage: 10,
    demoPassword: 'demo123',
  },
];

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Credenciales inválidas');
        }

        // Find user in database (email case-insensitive)
        const email = credentials.email.toLowerCase().trim();
        const user = users.find((u) => u.email === email);

        if (!user) {
          throw new Error('Usuario no encontrado');
        }

        // Verify password: si hay hash bcrypt configurado se usa compare(),
        // en caso contrario se compara con la contraseña en claro (demo/fallback).
        let isValid = false;
        if (user.password && user.password.startsWith('$2')) {
          isValid = await compare(credentials.password, user.password);
        } else {
          isValid = credentials.password === (user as any).demoPassword;
        }

        if (!isValid) {
          throw new Error('Contraseña incorrecta');
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          discountPercentage: user.discountPercentage,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.discountPercentage = user.discountPercentage;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.discountPercentage = token.discountPercentage as number;
      }
      return session;
    },
  },
  pages: {
    signIn: '/auth/login',
    signOut: '/',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};
