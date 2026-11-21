type Point = readonly [x: number, y: number, name: string, note: string]
const drum: Point[] = [
  [49, 15, "Precinto", "El cierre superior conserva el sello de fábrica del compuesto."],
  [49, 50, "Visor de nivel", "La ventana permite identificar el gel por su color."],
  [51, 83, "Base", "El aro de apoyo mantiene el bidón separado del suelo."],
]

export const inspectionPoints: Record<string, Point[]> = {
  ashpd: [
    [32, 57, "Emisor de portales", "La boca del emisor proyecta el portal sobre una superficie compatible."],
    [50, 48, "Núcleo de polaridad", "El cuerpo central alterna entre el espectro azul y el naranja."],
    [77, 29, "Carcasa exterior", "La cubierta blanca protege el conjunto y deja a la vista los brazos articulados."],
    [56, 77, "Pinza de manipulación", "Las tres pinzas rodean el emisor para sostener objetos durante las pruebas."],
  ],
  "botas-caida-libre": [
    [32, 23, "Caña", "La pieza alta acompaña el movimiento de la pierna."],
    [34, 65, "Ballesta", "El arco posterior absorbe el impacto al aterrizar."],
    [66, 78, "Suela", "La base distribuye el apoyo al pisar la cámara."],
  ],
  "torreta-centinela": [
    [50, 30, "Indicador óptico", "El visor rojo identifica el frente de la unidad."],
    [53, 53, "Carcasa", "Dos paneles blancos cubren el cuerpo central."],
    [70, 78, "Trípode", "Los tres apoyos definen la silueta de la unidad."],
  ],
  "rejilla-emancipacion": [
    [25, 36, "Marco", "Las columnas delimitan la abertura de paso."],
    [51, 48, "Cortina", "El campo luminoso ocupa la superficie interior."],
    [75, 82, "Apoyo", "Los soportes fijan la orientación del marco."],
  ],
  "gel-repulsion": drum, "gel-propulsion": drum,
  "paquete-desplazamiento-seguro": [
    [25, 61, "Dispositivo portátil", "La unidad ASHPD abre dos portales conectados."],
    [67, 54, "Ballesta posterior", "El arco de la bota amortigua la caída."],
    [81, 72, "Par de botas", "El paquete incluye el par con opción de sustitución por talla."],
  ],
  "paquete-cero-brechas": [
    [20, 48, "Unidad izquierda", "Primera de dos unidades del conjunto."],
    [50, 39, "Rejilla central", "El marco contiene la cortina luminosa."],
    [78, 50, "Unidad derecha", "Segunda unidad incluida en el mismo lote."],
  ],
  "combo-flujo-continuo": [
    [30, 35, "Gel azul", "Compuesto de repulsión para superficies elásticas."],
    [70, 39, "Gel naranja", "Compuesto de propulsión para desplazamiento horizontal."],
    [57, 62, "Aspersor", "El aplicador neumático forma parte del combo."],
  ],
  "certificacion-camaras": [
    [11, 46, "Portal de entrada", "Primer punto del recorrido de prueba."],
    [52, 66, "Plataforma", "Área central de los ejercicios de lógica."],
    [88, 39, "Portal de salida", "Segundo extremo del recorrido en la cámara."],
  ],
}
