import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private app: admin.app.App;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    try {
      const serviceAccountPath = this.configService.get('firebase.serviceAccountPath');
      const projectId = this.configService.get('firebase.projectId');

      // Inicializar Firebase Admin
      this.app = admin.initializeApp({
        credential: admin.credential.cert(serviceAccountPath),
        projectId: projectId,
      });

      
    } catch (error) {
      console.error('Firebase initialization failed:', error);
    }
  }

  get auth(): admin.auth.Auth {
    return this.app.auth();
  }

  get firestore(): admin.firestore.Firestore {
    return this.app.firestore();
  }

  // Verificar token ID de Firebase
  async verifyIdToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    return this.auth.verifyIdToken(idToken);
  }

  // Crear usuario con email y password
  async createUser(userData: {
    email: string;
    password?: string;
    displayName?: string;
    disabled?: boolean;
  }): Promise<admin.auth.UserRecord> {
    return this.auth.createUser(userData);
  }

  // Obtener usuario por UID
  async getUser(uid: string): Promise<admin.auth.UserRecord> {
    return this.auth.getUser(uid);
  }

  // Actualizar usuario
  async updateUser(uid: string, userData: admin.auth.UpdateRequest): Promise<admin.auth.UserRecord> {
    return this.auth.updateUser(uid, userData);
  }

  // Eliminar usuario
  async deleteUser(uid: string): Promise<void> {
    return this.auth.deleteUser(uid);
  }

  // Crear custom token
  async createCustomToken(uid: string, additionalClaims?: object): Promise<string> {
    return this.auth.createCustomToken(uid, additionalClaims);
  }

  // Listar usuarios con paginación
  async listUsers(maxResults = 1000, pageToken?: string): Promise<admin.auth.ListUsersResult> {
    return this.auth.listUsers(maxResults, pageToken);
  }
}