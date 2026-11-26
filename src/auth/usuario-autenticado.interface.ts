import { Rol } from '../users/rol.enum';

export interface UsuarioAutenticado {
  userId: string;
  username: string;
  rol: Rol;
}
