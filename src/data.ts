import profile from '../myova_perfil.json'

// Supplementary details from the supplied flyer (05) and storefront (06).
export const clinic = {
  name: 'LTF Magda Núñez',
  phone: '449 393 9609',
  education: 'Licenciada en Terapia Física por la Universidad Autónoma de Aguascalientes.',
  hours: [
    ['Lunes a viernes', '10:00 a 20:00'],
    ['Sábado', '9:00 a 14:00'],
  ],
  address: profile.ubicacion.direccion_publicada,
  maps:
    'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(profile.identidad.nombre_comercial + ', ' + profile.ubicacion.direccion_publicada),
  instagram: profile.instagram.url,
  handle: profile.identidad.usuario_instagram,
}
export const contact = 'https://wa.me/52' + clinic.phone.replaceAll(' ', '')
export const facebookPage = 'https://www.facebook.com/profile.php?id=61580700717121'
export const inquiry =
  contact +
  '?text=' +
  encodeURIComponent(
    'Hola, Magda. Me gustaría consultar disponibilidad para una valoración en MYOVA.',
  )
export const services = profile.servicios.lista_publicada
export const groups = [
  { title: 'Valoración y rehabilitación', ids: [0, 1, 10, 14] },
  { title: 'Dolor y movilidad', ids: [8, 3, 6, 7, 12, 15] },
  { title: 'Ejercicio y deporte', ids: [9, 2, 4, 5] },
  { title: 'Adulto mayor', ids: [11, 13] },
]
export const questions = [
  [
    '¿Cómo solicito una valoración?',
    'Escríbeme por WhatsApp para consultar disponibilidad y acordar tu cita.',
  ],
  [
    '¿Atienden a personas de todas las edades?',
    'Sí. Atiendo a personas de todas las edades, incluido el adulto mayor. También ofrezco prevención de caídas.',
  ],
  [
    '¿Puedo acudir por una lesión deportiva?',
    'Sí. Atiendo lesiones deportivas y ofrezco rehabilitación y ejercicio funcional.',
  ],
  [
    '¿Hay atención antes y después de una cirugía?',
    'Sí. Ofrezco atención pre y postoperatoria. Puedes escribirme por WhatsApp si tienes dudas sobre tu caso.',
  ],
  ['¿Dónde está el consultorio?', 'Mi consultorio está en ' + clinic.address + '.'],
]
export const links = [
  ['Magda Núñez', 'magda'],
  ['Servicios', 'servicios'],
  ['Reseñas', 'resenas'],
  ['Consultorio', 'consultorio'],
  ['Ubicación', 'ubicacion'],
  ['Preguntas', 'preguntas'],
]
export const schema = {
  '@context': 'https://schema.org',
  '@type': 'MedicalClinic',
  name: profile.metadatos.marca,
  description: profile.identidad.descripcion_publica,
  telephone: '+52 ' + clinic.phone,
  sameAs: [clinic.instagram],
  hasMap: clinic.maps,
  address: {
    '@type': 'PostalAddress',
    streetAddress: clinic.address.split(',')[0],
    addressLocality: profile.ubicacion.ciudad,
    addressRegion: profile.ubicacion.estado,
    postalCode: profile.ubicacion.codigo_postal,
    addressCountry: 'MX',
  },
  availableService: services.map((name) => ({ '@type': 'PhysicalTherapy', name })),
}



