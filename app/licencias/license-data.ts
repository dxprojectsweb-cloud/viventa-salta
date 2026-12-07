export type LicenseModel = "use" | "white_label" | "api" | "custom";

export const licenseModels: { id: LicenseModel; title: string; text: string }[] = [
  {
    id: "use",
    title: "Licencia de uso",
    text: "Usa la plataforma de Viventa con su identidad y funciones actuales, con un alquiler periódico acordado por contrato.",
  },
  {
    id: "white_label",
    title: "Marca blanca",
    text: "La misma experiencia con la marca, los colores y el dominio de tu empresa.",
  },
  {
    id: "api",
    title: "Integración o API",
    text: "Incorporá módulos puntuales (ficha con plano, reseñas, consultas) dentro de tu propio portal.",
  },
  {
    id: "custom",
    title: "Acuerdo a medida",
    text: "Combinaciones, desarrollos adicionales o alianzas comerciales que se definen en conversación.",
  },
];

export const included = [
  "Fichas con fotos, plano 2D, enlace opcional a recorrido 3D y mapa",
  "Búsqueda por operación, tipo, dormitorios, moneda y precio",
  "Cuentas separadas para propietarios/vendedores y clientes",
  "Consultas a anunciantes y reseñas recíprocas entre ambas partes",
  "Políticas de seguridad por fila (RLS) y datos de contacto protegidos",
];

export const notIncluded = [
  "Reservas o señas dentro de la plataforma",
  "Firma de contratos o cobro de alquileres",
  "Validación de identidad de los usuarios",
  "Notificaciones automáticas al anunciante por nuevas consultas",
];

export const faqs: { q: string; a: string }[] = [
  {
    q: "¿Qué estoy licenciando exactamente?",
    a: "El derecho a usar la plataforma Viventa bajo las condiciones de un contrato escrito. El alcance, el plazo y la propiedad del código se definen en ese contrato.",
  },
  {
    q: "¿Qué pasa con los datos de mis usuarios?",
    a: "Se acuerda por contrato quién es responsable de los datos y dónde se alojan. La plataforma ya separa los datos de contacto y controla el acceso con políticas por fila.",
  },
  {
    q: "¿Hay soporte y mantenimiento?",
    a: "Se define según el modelo elegido. Esta página es informativa: los niveles de soporte se confirman en la propuesta comercial.",
  },
  {
    q: "¿Se puede personalizar?",
    a: "Sí, desde la marca hasta módulos específicos. Los desarrollos a medida se presupuestan por separado.",
  },
];
