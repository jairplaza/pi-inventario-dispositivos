// Fuerza la base de datos de pruebas ANTES de que se cargue la aplicación.
// ConfigModule no sobrescribe variables que ya existen en process.env.
process.env.DB_NAME = 'inventario_test';

export {};
