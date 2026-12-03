# SweetCharm | Sistema de gestión de reseñas

## Descripción

SweetCharm es una aplicación web para una cafetería que permite consultar su menú, conocer sus sucursales y registrar reseñas sobre sus productos. Integra un sistema experto desarrollado en Prolog para clasificar las opiniones de los clientes y un panel administrativo para gestionar productos, consultar estadísticas y generar reportes.

El proyecto utiliza la arquitectura Modelo–Vista–Controlador (MVC) e integra servicios locales y en la nube.

## Objetivo

Facilitar la recopilación, clasificación y consulta de las opiniones de los clientes mediante una plataforma web que apoye la gestión de productos y la evaluación de la satisfacción del consumidor.

## Funcionalidades

### Clientes

- Consulta del menú con imágenes, precios y descripciones.
- Visualización de reseñas y calificaciones promedio por producto.
- Registro de opiniones mediante un formulario web con calificación de una a cinco estrellas.
- Consulta de sucursales.

### Administradores

- Registro e inicio de sesión mediante correo electrónico y contraseña.
- Recuperación de contraseña por correo electrónico.
- Opción para mostrar u ocultar la contraseña.
- Control de acceso al panel entre pestañas del mismo navegador.
- Registro de nuevos productos con nombre, precio, descripción e imagen.
- Consulta de estadísticas y eliminación de reseñas.
- Bitácora de actividad de clientes y administradores, sin registrar nuevas direcciones IP.
- Impresión, guardado y envío de reportes PDF al correo del administrador, sin incluir el formulario de alta de productos.

## Tecnologías utilizadas

| Tecnología | Función |
| --- | --- |
| HTML5, CSS3 y JavaScript | Interfaz web e interacción con el usuario. |
| Node.js y Express | Servidor y API REST. |
| MongoDB Atlas | Almacenamiento de productos, administradores, sesiones y bitácora. |
| SWI-Prolog | Clasificación y persistencia de reseñas mediante una base de conocimiento. |
| Express Session y Connect Mongo | Gestión y persistencia de sesiones. |
| Nodemailer | Envío de reportes y recuperación de contraseña mediante SMTP. |
| PDFKit | Generación del reporte PDF enviado por correo. |
| dotenv | Configuración mediante variables de entorno. |
| Express Rate Limit | Limitación de solicitudes en rutas sensibles. |

## Arquitectura del proyecto

```text
SweetCharm/
├── controllers/       # Lógica de las solicitudes
├── models/            # Acceso y gestión de datos
├── views/             # Páginas HTML
├── routes/            # Rutas web y API REST
├── middleware/        # Autorización administrativa
├── services/          # MongoDB, Prolog, correo, PDF y bitácora
├── prolog/
│   ├── bdc.pl         # Base de conocimiento de reseñas
│   ├── integracion_web.pl
│   └── CafeteriaSE_productos.pl
├── src/
│   ├── css/           # Estilos
│   └── js/            # Interacción del lado del cliente
├── server.js          # Punto de entrada
├── package.json      # Dependencias y comandos
├── .gitignore
└── .env              # Configuración local (no publicar)
```

## Funcionamiento del sistema experto

1. El cliente selecciona un producto y registra su opinión.
2. JavaScript envía los datos a la API de Express.
3. El servidor valida el producto y comunica los datos a SWI-Prolog.
4. Prolog clasifica la puntuación y almacena la opinión en `prolog/bdc.pl`.
5. El servidor combina las reseñas de Prolog con los productos de MongoDB y calcula sus promedios.
6. Los resultados se muestran en el catálogo y en el panel administrativo.

| Estrellas | Clasificación |
| --- | --- |
| 5 | Excelente |
| 4 | Bueno |
| 3 | Regular |
| 2 | Malo |
| 1 | Muy malo |

## Integración de materias

- **Inteligencia Artificial:** sistema experto basado en hechos y reglas de Prolog para clasificar las opiniones.
- **Infraestructura de Servicios Digitales:** servidor Node.js, almacenamiento en MongoDB Atlas, gestión de sesiones y servicio SMTP.
- **Interacción con Servicios Digitales:** interfaz web, formularios, catálogo, consumo de API REST y panel administrativo.

## Instalación y ejecución

### Requisitos

- Node.js (se recomienda una versión LTS vigente) y npm.
- SWI-Prolog instalado y disponible en el PATH.
- Una base de datos MongoDB Atlas con usuario autorizado y acceso de red configurado.
- Una cuenta SMTP para el envío de correos.

### 1. Obtener el proyecto

Clona el repositorio desde GitHub o descarga su código fuente y abre una terminal en la carpeta que contiene `package.json`.

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar las variables de entorno

Crea un archivo `.env` en la raíz del proyecto con los siguientes campos. Sustituye los valores de ejemplo por tu propia configuración.

```dotenv
MONGODB_URI=
MONGODB_DB=sweetcharm
SESSION_SECRET=
ADMIN_REGISTRATION_CODE=
PORT=3000
COOKIE_SECURE=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

`SESSION_SECRET` debe tener al menos 32 caracteres y `ADMIN_REGISTRATION_CODE` al menos 16. Utiliza valores aleatorios y privados. El código de registro es necesario para crear administradores. Si utilizas Gmail, configura las credenciales SMTP correspondientes, como una contraseña de aplicación cuando esté disponible. Para HTTPS en producción, configura `COOKIE_SECURE=true`.

Comprueba que Prolog esté instalado:

```bash
swipl --version
```

Si no está disponible en el PATH, puedes definir `SWIPL_PATH` en `.env` con la ruta al ejecutable de SWI-Prolog.

### 4. Iniciar el servidor

```bash
npm start
```

### 5. Abrir la aplicación

- Página principal: http://localhost:3000
- Panel administrativo: http://localhost:3000/admin.html

## Seguridad

- Contraseñas de 8 a 128 caracteres, con al menos una mayúscula y un carácter especial al registrar o restablecer una cuenta.
- Almacenamiento de contraseñas mediante hash con salt y scrypt.
- Rutas administrativas protegidas mediante sesiones.
- Cookies HTTP-only y SameSite Strict.
- Código privado para el registro de administradores.
- Enlaces de recuperación con vigencia de 15 minutos.
- Limitación de solicitudes de autenticación y envío de reportes.

## Publicación en GitHub

No publiques `.env`, `node_modules/` ni credenciales. El archivo `.gitignore` ya excluye los dos primeros. Revisa también `prolog/bdc.pl` y cualquier imagen o dato de prueba antes de subirlos: utiliza información ficticia o anonimizada en un repositorio público. Conserva una base de conocimiento válida y escribible para ejecutar el proyecto.

GitHub permite alojar el código fuente; para ejecutar la aplicación completa en Internet se necesita un servidor compatible con Node.js y SWI-Prolog. GitHub Pages por sí solo no ejecuta este backend.

## Conclusión

SweetCharm integra desarrollo web, inteligencia artificial simbólica y servicios digitales para ofrecer una solución que facilita la gestión de productos y reseñas, así como la consulta de información útil para la administración de una cafetería.
