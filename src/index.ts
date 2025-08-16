import { build } from './app';
import { config } from './config/environment';

const start = async (): Promise<void> => {
  try {
    const server = build({ logger: true });

    // Registrar el hook de cierre graceful
    const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        console.log(`Recibida señal ${signal}, cerrando servidor...`);
        await server.close();
        process.exit(0);
      });
    });

    // Iniciar el servidor
    await server.listen({
      port: config.PORT,
      host: config.HOST,
    });

    console.log(`🚀 Servidor corriendo en http://${config.HOST}:${config.PORT}`);
    console.log(`📚 Documentación disponible en http://${config.HOST}:${config.PORT}/documentation`);
  } catch (err) {
    console.error('Error al iniciar el servidor:', err);
    process.exit(1);
  }
};

start();
