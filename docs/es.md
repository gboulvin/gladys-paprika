# Paprika

Las recetas, los menús y la lista de la compra de [Paprika Recipe Manager](https://www.paprikaapp.com) en Gladys. El servicio pasa por la nube de Paprika: la integración necesita Internet y nunca modifica tus datos (solo lectura).

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Paprika** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abre la pestaña **Configuración** y rellena:

- **Correo** y **Contraseña** de tu cuenta de Paprika (la de las apps de Paprika; la integración usa el servicio de sincronización no oficial de las apps, ya que Paprika no ofrece API pública);
- **Intervalo de actualización**: cada cuánto se lee Paprika (mínimo 5 minutos, 15 por defecto).

Haz clic en **Probar la conexión** para comprobar las credenciales: el mensaje indica el número de recetas, comidas de hoy y artículos por comprar.

## Uso

Añade el dispositivo **Paprika** desde la pestaña Descubrimiento. Sus funciones:

- **Recetas**, **Comidas planificadas hoy**, **Compras pendientes**: contadores;
- **Menú de hoy** y **Menú de mañana**: texto con los nombres de las comidas del planificador.

## Escenas y paneles

**Disparadores**

- **Comida planificada**: se añade una comida al planificador para hoy o más adelante. Filtro por comida (desayuno, almuerzo, cena, merienda). Variables: `name`, `meal_type`, `date`.
- **Artículo de compra añadido**: se añade un artículo a la lista. Variable: `name`.

La primera lectura tras un arranque solo registra el estado actual: no se dispara ningún evento por lo que ya existe.

**Acciones**

- **Actualizar Paprika**: lee Paprika ahora. Salidas: `recipes`, `meals_today`, `groceries_to_buy`.
- **Obtener el menú**: las comidas de hoy o de mañana. Salidas: `menu` (nombres separados por ·), `meals` (número). Útil para anunciar el menú por la mañana.

**Widget**

**Menú de Paprika**: las comidas de hoy, los tres contadores y un botón **Actualizar**.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-paprika/issues).
