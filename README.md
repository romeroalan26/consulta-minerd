# Consulta de Nómina MINERD

Una aplicación sencilla de React construida con Vite para consultar el comprobante de pago de empleados del Ministerio de Educación de la República Dominicana (MINERD). 

La aplicación realiza scraping del WebForm de ASP.NET original, extrayendo la información y presentándola a través de una interfaz de usuario moderna, limpia y responsive.

## Características

- 🎨 **Diseño Premium**: Interfaz limpia, responsiva y compatible con "Dark Mode" de forma automática.
- ⚡ **Vite + React**: Entorno de desarrollo rápido.
- 🔄 **Bypass de CORS**: Configuración de Proxy integrado en Vite para saltar las restricciones de seguridad del navegador.
- 🧩 **Parser Automático**: Parsea el HTML devuelto por los servidores de MINERD usando `DOMParser` para mostrar los datos nativamente.

## Requisitos Previos

- Node.js (v18+)
- npm o yarn

## Instalación

1. Clona el repositorio:
   ```bash
   git clone <tu-repositorio>
   cd consultanomina
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

## Ejecución en Desarrollo

Para arrancar el servidor local con el proxy activo:

```bash
npm run dev
```

La aplicación se abrirá en `http://localhost:5173`. 

## Uso

1. Introduce tu cédula (sin guiones obligatorios).
2. Introduce los últimos 4 dígitos de tu cuenta asociada.
3. Haz clic en "Buscar Comprobante".

## Aspectos Técnicos

El backend del MINERD utiliza **ASP.NET WebForms**. Para poder realizar la consulta correctamente, la aplicación realiza:
1. Una llamada inicial `GET` a `https://forms.minerd.gob.do` a través del proxy para extraer los campos ocultos de validación (`__VIEWSTATE`, `__EVENTVALIDATION`, etc.).
2. Una llamada `POST` inyectando estos tokens junto con las credenciales de búsqueda enviadas desde el formulario de React.

*Nota: Esta aplicación es únicamente para propósitos de prueba de concepto o uso personal. No almacena ningún dato introducido por el usuario.*
