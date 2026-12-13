# Ultron Alquileres Mobile

App mobile del sistema de alquiler de inmuebles. Reutiliza la interfaz glass de Ultron Activos Mobile.

## Requisitos

- Node.js 22
- Backend en `http://localhost:8082`

## Desarrollo

```bash
npm install
npm start
```

Abrí `http://localhost:4200/`. El canal Desarrollo apunta al backend local.

Usuario inicial: `ADMIN` / `Admin123!`

Desde el inicio se registran clientes, funcionarios, propietarios y proveedores. En el detalle de un funcionario o de un propietario se puede asignar un usuario de acceso.

También se registran inmuebles, categorías de casa, pastura y bosque, inquilinos y cobros. En el detalle de un inmueble se alquila la casa, la pastura o la mecanizada. En Cobros se elige el cliente, se ven sus deudas pendientes y se cobran las seleccionadas.
