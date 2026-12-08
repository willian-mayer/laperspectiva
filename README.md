# La Perspectiva

Portal de noticias hecho con **Next.js 16** y **AWS Amplify (Gen 3)**: base de datos PostgreSQL, ingreso de usuarios y hosting en un solo servicio.

## Qué incluye

- **Sitio público**: portada armada solo con lo publicado (nota principal, últimas noticias, bloques por sección y columna de Opinión), página de cada nota, secciones y página de autor.
- **Redacción** en `/panel`, con tres roles:
  - **Administrador**: invita al equipo, publica, despublica, elige la nota principal y edita todo.
  - **Periodista**: escribe notas y las envía a revisión.
  - **Columnista**: escribe columnas de opinión y las envía a revisión.
- **Editor de texto enriquecido** con negrita, títulos, citas, listas, enlaces e imágenes, más una imagen de portada con epígrafe.
- **Importar desde Word (.docx)**: el texto, los títulos y las imágenes del documento pasan al editor. Si el documento empieza con un "Título", se usa como título de la nota.
- **Seguridad en la base de datos (RLS)**: un lector solo puede ver lo publicado, un periodista no puede publicar ni ver borradores ajenos, etc. Estas reglas se aplican aunque alguien llame a la API directamente.

## Estructura

```
amplify.jsonc          Configuración de Amplify (build y login)
migrations/            SQL de la base: tablas, roles y reglas de seguridad
app/(sitio)/           Sitio público (portada, nota, sección, autor)
app/panel/             Redacción (notas, editor, equipo, perfil) y acciones del servidor
app/api/upload/        Subida de imágenes
app/media/             Entrega de imágenes
components/            Editor, tarjetas de notas, etc.
lib/                   Conexión con Amplify, consultas, importación .docx, imágenes
```

---

## Puesta en marcha (paso a paso)

### 1. Requisitos

- Node.js 20 o superior y Git.
- Una cuenta de AWS y la **última versión de AWS CLI v2** ([instalación](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)). Comprueba que tengas el comando nuevo con `aws amplifygen3 help`.
- Tus credenciales de AWS configuradas (`aws configure` o `aws login`).
- Elige una región donde esté disponible el nuevo Amplify. Brasil no está entre ellas; **us-east-1 (Virginia)** es la más cercana con buena latencia. Puedes fijarla con `aws configure set region us-east-1`.

### 2. Subir el código a GitHub

Crea un repositorio vacío en GitHub (por ejemplo, `laperspectiva`) y luego ejecuta en esta carpeta:

```bash
npm install            # genera package-lock.json (necesario para el build)
git init
git add .
git commit -m "La Perspectiva: primera versión"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/laperspectiva.git
git push -u origin main
```

### 3. Crear la app en Amplify conectada a GitHub

Desde la carpeta del proyecto:

```bash
aws amplifygen3 app create --name laperspectiva --git .
```

Si es la primera vez, Amplify abre el navegador para instalar su app de GitHub y darle acceso al repositorio. Desde ese momento, **cada `git push` a `main` despliega el sitio a producción**. Para cambiar la rama, usa `aws amplifygen3 app edit --git-branch`.

El primer despliegue crea la base de datos y aplica las migraciones de `migrations/`. También puedes desplegar a mano:

```bash
aws amplifygen3 deploy                 # entorno de prueba (preview)
aws amplifygen3 deploy -e production   # producción
```

Al terminar, el comando muestra la dirección del sitio en la línea `Visit:`.

### 4. Conectar el almacenamiento de imágenes (S3)

El nuevo Amplify todavía no guarda archivos por sí mismo, así que las imágenes van a un bucket de S3 que conectas a la app. Usa un nombre de bucket único:

```bash
aws s3 mb s3://laperspectiva-imagenes-TUNOMBRE --region us-east-1
aws amplifygen3 integration connect s3 --name imagenes --id laperspectiva-imagenes-TUNOMBRE --env preview --env production
```

Con esto la app recibe `BUCKET_NAME` y `BUCKET_REGION`, y obtiene permiso para leer y escribir en el bucket. **Vuelve a desplegar** (con un `git push` o `aws amplifygen3 deploy`) para que tome los cambios. El bucket sigue siendo privado: las imágenes se entregan a través del sitio (`/media/...`) y quedan en la caché del CDN.

### 5. Crear tu usuario administrador

Hazlo **apenas termine el primer despliegue**:

1. Abre `https://TU-SITIO/ingresar` y haz clic en **Crear mi cuenta**.
2. **La primera persona que ingresa al sitio queda como administrador.** Después de eso, nadie puede entrar al panel sin una invitación.

Preview y producción tienen bases de datos y usuarios separados, así que tienes que crear tu cuenta en cada uno.

> Si otra persona se registrara antes que tú, revisa quién es el admin con `aws amplifygen3 backend db query` (consulta `select * from profiles`) y corrígelo, o recrea el entorno.

### 6. Invitar al equipo

En **Panel → Equipo**, escribe el nombre, el email y el rol de cada persona. Luego envíale el enlace `https://TU-SITIO/ingresar`. Cuando cree su cuenta con **ese mismo email**, entrará directo a la redacción con su rol.

Si das de baja a alguien, pierde el acceso al panel, pero sus notas publicadas siguen en el sitio con su firma.

---

## Flujo de trabajo de la redacción

1. Un periodista o columnista escribe la nota (o la importa desde un .docx), elige la sección y la portada, y la **envía a revisión**.
2. El admin ve el aviso "notas esperando revisión", la revisa y la **publica**. Ahí aparece en la portada.
3. El admin puede marcar una nota como **principal** para que encabece la portada. Solo puede haber una a la vez.
4. Una vez publicada, solo el admin puede editarla o despublicarla.

Para que los periodistas publiquen directamente sin revisión, hay que cambiar las reglas `articles_insert_staff` y `articles_update_staff` en una migración nueva, además de la comprobación en `app/panel/actions.ts`.

## Desarrollo local (opcional)

Con Docker (o Finch) abierto:

```bash
npm install
aws amplifygen3 local run
```

Esto levanta en tu computadora la base de datos, el login y el sitio en `http://localhost:3000`, sin costo y sin cuenta de AWS. En modo local, las imágenes se guardan en la carpeta `.local-media/`.

Para cambiar la base de datos, crea una migración nueva (`aws amplifygen3 local migration create ...`) en lugar de editar la existente.

## Costos

El sitio funciona en el **plan Basic gratuito** de Amplify (hosting, base de datos y login). Ten en cuenta que en ese plan, si se agota la cuota mensual, el sitio se pausa hasta el mes siguiente. Para un medio con tráfico real conviene el plan **Pro (USD 20/mes)**. El bucket S3 se factura aparte y suele costar centavos al mes para un volumen normal de imágenes.

## Comandos útiles

```bash
npm run typecheck                                  # revisar tipos
npm run lint                                       # revisar código
aws amplifygen3 rollback --env production          # volver a la versión anterior del sitio
aws amplifygen3 logs get                           # ver registros
```
