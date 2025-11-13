console.log("=== SISTEMA AVANZADO DE GESTIÓN DE BIBLIOTECA ===\n");

// Base de datos ampliada de libros
const libros = [
  { id: 1, titulo: "JavaScript: The Good Parts", autor: "Douglas Crockford", genero: "Programación", anio: 2008, paginas: 176, disponible: true, vecessPrestado: 45 },
  { id: 2, titulo: "Clean Code", autor: "Robert C. Martin", genero: "Programación", anio: 2008, paginas: 464, disponible: false, vecessPrestado: 78 },
  { id: 3, titulo: "The Pragmatic Programmer", autor: "Andrew Hunt", genero: "Programación", anio: 1999, paginas: 352, disponible: true, vecessPrestado: 62 },
  { id: 4, titulo: "1984", autor: "George Orwell", genero: "Ficción", anio: 1949, paginas: 328, disponible: true, vecessPrestado: 156 },
  { id: 5, titulo: "To Kill a Mockingbird", autor: "Harper Lee", genero: "Ficción", anio: 1960, paginas: 336, disponible: false, vecessPrestado: 134 },
  { id: 6, titulo: "The Clean Coder", autor: "Robert C. Martin", genero: "Programación", anio: 2011, paginas: 256, disponible: true, vecessPrestado: 52 },
  { id: 7, titulo: "Design Patterns", autor: "Gang of Four", genero: "Programación", anio: 1994, paginas: 416, disponible: true, vecessPrestado: 89 },
  { id: 8, titulo: "Pride and Prejudice", autor: "Jane Austen", genero: "Ficción", anio: 1813, paginas: 432, disponible: true, vecessPrestado: 98 },
  { id: 9, titulo: "The Great Gatsby", autor: "F. Scott Fitzgerald", genero: "Ficción", anio: 1925, paginas: 180, disponible: false, vecessPrestado: 145 },
  { id: 10, titulo: "Refactoring", autor: "Martin Fowler", genero: "Programación", anio: 1999, paginas: 448, disponible: true, vecessPrestado: 71 }
];

// Base de datos de usuarios
const usuarios = new Map([
  [1, { id: 1, nombre: "Ana García", email: "ana@email.com", prestamosActivos: [], historial: [] }],
  [2, { id: 2, nombre: "Carlos López", email: "carlos@email.com", prestamosActivos: [], historial: [] }],
  [3, { id: 3, nombre: "María Rodríguez", email: "maria@email.com", prestamosActivos: [], historial: [] }]
]);

// Registro de préstamos activos
const prestamosActivos = new Map();

// Sistema de gestión avanzado
const bibliotecaAvanzada = {
  // ============================================
  // BÚSQUEDA AVANZADA POR MÚLTIPLES CRITERIOS
  // ============================================
  busquedaAvanzada({ titulo, autor, genero, anioMin, anioMax, paginasMin, paginasMax, disponible } = {}) {
    return libros.filter(libro => {
      const { titulo: t, autor: a, genero: g, anio, paginas, disponible: d } = libro;
      
      return (
        (!titulo || t.toLowerCase().includes(titulo.toLowerCase())) &&
        (!autor || a.toLowerCase().includes(autor.toLowerCase())) &&
        (!genero || g.toLowerCase() === genero.toLowerCase()) &&
        (!anioMin || anio >= anioMin) &&
        (!anioMax || anio <= anioMax) &&
        (!paginasMin || paginas >= paginasMin) &&
        (!paginasMax || paginas <= paginasMax) &&
        (disponible === undefined || d === disponible)
      );
    });
  },

  // Búsqueda con ordenamiento
  buscarYOrdenar(criterios, ordenarPor = 'titulo', ascendente = true) {
    const resultados = this.busquedaAvanzada(criterios);
    
    return resultados.sort((a, b) => {
      const valorA = a[ordenarPor];
      const valorB = b[ordenarPor];
      
      if (typeof valorA === 'string') {
        return ascendente 
          ? valorA.localeCompare(valorB)
          : valorB.localeCompare(valorA);
      }
      
      return ascendente ? valorA - valorB : valorB - valorA;
    });
  },

  // ============================================
  // SISTEMA DE USUARIOS Y PRÉSTAMOS
  // ============================================
  prestarLibro(libroId, usuarioId, diasPrestamo = 14) {
    const libro = libros.find(({ id }) => id === libroId);
    const usuario = usuarios.get(usuarioId);

    if (!libro) return { exito: false, mensaje: "❌ Libro no encontrado" };
    if (!usuario) return { exito: false, mensaje: "❌ Usuario no encontrado" };
    if (!libro.disponible) return { exito: false, mensaje: "❌ Libro no disponible" };
    
    // Verificar límite de préstamos (máximo 3 por usuario)
    if (usuario.prestamosActivos.length >= 3) {
      return { exito: false, mensaje: "❌ Usuario ha alcanzado el límite de préstamos" };
    }

    // Crear registro de préstamo
    const fechaPrestamo = new Date();
    const fechaDevolucion = new Date();
    fechaDevolucion.setDate(fechaDevolucion.getDate() + diasPrestamo);

    const prestamo = {
      id: prestamosActivos.size + 1,
      libroId,
      usuarioId,
      fechaPrestamo: fechaPrestamo.toISOString(),
      fechaDevolucionEsperada: fechaDevolucion.toISOString(),
      fechaDevolucionReal: null,
      multaPagada: false
    };

    // Actualizar estado
    libro.disponible = false;
    libro.vecessPrestado++;
    usuario.prestamosActivos.push(prestamo);
    prestamosActivos.set(prestamo.id, prestamo);

    return { 
      exito: true, 
      mensaje: `✅ Libro "${libro.titulo}" prestado a ${usuario.nombre}`,
      prestamo
    };
  },

  devolverLibro(prestamoId) {
    const prestamo = prestamosActivos.get(prestamoId);
    if (!prestamo) return { exito: false, mensaje: "❌ Préstamo no encontrado" };

    const libro = libros.find(({ id }) => id === prestamo.libroId);
    const usuario = usuarios.get(prestamo.usuarioId);
    
    prestamo.fechaDevolucionReal = new Date().toISOString();
    
    // Calcular multa si hay retraso
    const multa = this.calcularMulta(prestamo);
    
    // Actualizar estado
    libro.disponible = true;
    usuario.prestamosActivos = usuario.prestamosActivos.filter(p => p.id !== prestamoId);
    usuario.historial.push({ ...prestamo, multa });
    prestamosActivos.delete(prestamoId);

    return {
      exito: true,
      mensaje: `✅ Libro "${libro.titulo}" devuelto por ${usuario.nombre}`,
      multa,
      diasRetraso: multa.diasRetraso
    };
  },

  // ============================================
  // SISTEMA DE MULTAS
  // ============================================
  calcularMulta(prestamo) {
    const { fechaDevolucionEsperada, fechaDevolucionReal } = prestamo;
    const fechaEsperada = new Date(fechaDevolucionEsperada);
    const fechaReal = new Date(fechaDevolucionReal || new Date());
    
    const diferenciaDias = Math.floor((fechaReal - fechaEsperada) / (1000 * 60 * 60 * 24));
    const diasRetraso = Math.max(0, diferenciaDias);
    const multaPorDia = 0.50; // $0.50 por día
    const montoTotal = diasRetraso * multaPorDia;

    return {
      diasRetraso,
      montoPorDia: multaPorDia,
      montoTotal: parseFloat(montoTotal.toFixed(2)),
      tieneMulta: diasRetraso > 0
    };
  },

  obtenerMultasPendientes(usuarioId) {
    const usuario = usuarios.get(usuarioId);
    if (!usuario) return [];

    return usuario.prestamosActivos
      .map(prestamo => {
        const libro = libros.find(({ id }) => id === prestamo.libroId);
        const multa = this.calcularMulta(prestamo);
        return { ...prestamo, libro, multa };
      })
      .filter(({ multa }) => multa.tieneMulta);
  },

  // ============================================
  // HISTORIAL DE PRÉSTAMOS
  // ============================================
  obtenerHistorialUsuario(usuarioId) {
    const usuario = usuarios.get(usuarioId);
    if (!usuario) return { error: "Usuario no encontrado" };

    const { nombre, email, prestamosActivos: activos, historial } = usuario;
    
    const historialCompleto = historial.map(prestamo => {
      const libro = libros.find(({ id }) => id === prestamo.libroId);
      return {
        libro: libro.titulo,
        autor: libro.autor,
        fechaPrestamo: new Date(prestamo.fechaPrestamo).toLocaleDateString(),
        fechaDevolucion: new Date(prestamo.fechaDevolucionReal).toLocaleDateString(),
        multa: prestamo.multa
      };
    });

    const activosInfo = activos.map(prestamo => {
      const libro = libros.find(({ id }) => id === prestamo.libroId);
      const multaActual = this.calcularMulta(prestamo);
      return {
        libro: libro.titulo,
        autor: libro.autor,
        fechaPrestamo: new Date(prestamo.fechaPrestamo).toLocaleDateString(),
        fechaDevolucionEsperada: new Date(prestamo.fechaDevolucionEsperada).toLocaleDateString(),
        multaActual
      };
    });

    return {
      usuario: { nombre, email },
      prestamosActivos: activosInfo,
      historialCompletado: historialCompleto,
      totalPrestamos: historial.length + activos.length,
      multasTotales: historial.reduce((sum, p) => sum + (p.multa?.montoTotal || 0), 0)
    };
  },

  // ============================================
  // REPORTES DE POPULARIDAD
  // ============================================
  obtenerLibrosMasPopulares(limite = 5) {
    return [...libros]
      .sort((a, b) => b.vecessPrestado - a.vecessPrestado)
      .slice(0, limite)
      .map(({ titulo, autor, vecessPrestado, genero }, index) => ({
        ranking: index + 1,
        titulo,
        autor,
        genero,
        vecessPrestado
      }));
  },

  obtenerEstadisticasGenero() {
    return Object.entries(
      libros.reduce((acc, { genero, vecessPrestado, disponible }) => {
        if (!acc[genero]) {
          acc[genero] = {
            totalLibros: 0,
            disponibles: 0,
            prestados: 0,
            totalPrestamosHistoricos: 0
          };
        }
        acc[genero].totalLibros++;
        acc[genero].totalPrestamosHistoricos += vecessPrestado;
        if (disponible) acc[genero].disponibles++;
        else acc[genero].prestados++;
        return acc;
      }, {})
    ).map(([genero, stats]) => ({
      genero,
      ...stats,
      promedioPrestamosPorLibro: (stats.totalPrestamosHistoricos / stats.totalLibros).toFixed(1)
    }));
  },

  obtenerAutoresMasLeidos() {
    const autoresMap = libros.reduce((acc, { autor, vecessPrestado }) => {
      acc[autor] = (acc[autor] || 0) + vecessPrestado;
      return acc;
    }, {});

    return Object.entries(autoresMap)
      .sort(([, a], [, b]) => b - a)
      .map(([autor, prestamos]) => ({ autor, totalPrestamos: prestamos }));
  },

  // Análisis de tendencias por año
  analizarTendenciasPorAnio() {
    const decadas = libros.reduce((acc, { anio, vecessPrestado, titulo }) => {
      const decada = Math.floor(anio / 10) * 10;
      if (!acc[decada]) {
        acc[decada] = { libros: [], totalPrestamos: 0 };
      }
      acc[decada].libros.push(titulo);
      acc[decada].totalPrestamos += vecessPrestado;
      return acc;
    }, {});

    return Object.entries(decadas)
      .sort(([a], [b]) => b - a)
      .map(([decada, { libros, totalPrestamos }]) => ({
        decada: `${decada}s`,
        cantidadLibros: libros.length,
        totalPrestamos,
        promedioPorLibro: (totalPrestamos / libros.length).toFixed(1)
      }));
  },

  // ============================================
  // REPORTES GENERALES
  // ============================================
  generarReporteCompleto() {
    const totalLibros = libros.length;
    const disponibles = libros.filter(({ disponible }) => disponible).length;
    const prestados = totalLibros - disponibles;
    const totalUsuarios = usuarios.size;
    const prestamosActualesCount = prestamosActivos.size;

    // Multas pendientes totales
    const multasPendientes = Array.from(usuarios.values())
      .flatMap(usuario => this.obtenerMultasPendientes(usuario.id))
      .reduce((sum, { multa }) => sum + multa.montoTotal, 0);

    return {
      resumen: {
        totalLibros,
        disponibles,
        prestados,
        totalUsuarios,
        prestamosActuales: prestamosActualesCount,
        multasPendientesTotal: parseFloat(multasPendientes.toFixed(2))
      },
      topLibros: this.obtenerLibrosMasPopulares(3),
      estadisticasGenero: this.obtenerEstadisticasGenero(),
      topAutores: this.obtenerAutoresMasLeidos().slice(0, 3)
    };
  }
};

// ============================================
// DEMOSTRACIONES Y CASOS DE USO
// ============================================

console.log("📖 BÚSQUEDA AVANZADA\n");
console.log("Búsqueda: Libros de programación disponibles:");
const resultadoBusqueda = bibliotecaAvanzada.busquedaAvanzada({
  genero: "Programación",
  disponible: true
});
resultadoBusqueda.forEach(({ titulo, autor, anio, paginas }) => {
  console.log(`  • "${titulo}" - ${autor} (${anio}, ${paginas} pág.)`);
});

console.log("\nBúsqueda: Libros publicados después del 2000 con menos de 300 páginas:");
const busquedaCompleja = bibliotecaAvanzada.busquedaAvanzada({
  anioMin: 2000,
  paginasMax: 300
});
busquedaCompleja.forEach(({ titulo, anio, paginas }) => {
  console.log(`  • "${titulo}" (${anio}, ${paginas} pág.)`);
});

console.log("\n\n🎭 SISTEMA DE PRÉSTAMOS Y USUARIOS\n");

// Realizar préstamos
const { mensaje: msg1, prestamo: p1 } = bibliotecaAvanzada.prestarLibro(1, 1, 14);
console.log(msg1);

const { mensaje: msg2 } = bibliotecaAvanzada.prestarLibro(4, 1, 7);
console.log(msg2);

const { mensaje: msg3 } = bibliotecaAvanzada.prestarLibro(7, 2, 21);
console.log(msg3);

// Simular préstamo con retraso (modificando fecha para demostración)
const { prestamo: prestamoConRetraso } = bibliotecaAvanzada.prestarLibro(3, 2, 7);
// Simular que el préstamo fue hace 10 días
const fechaPasada = new Date();
fechaPasada.setDate(fechaPasada.getDate() - 10);
prestamoConRetraso.fechaPrestamo = fechaPasada.toISOString();
const fechaDevEsperada = new Date(fechaPasada);
fechaDevEsperada.setDate(fechaDevEsperada.getDate() + 7);
prestamoConRetraso.fechaDevolucionEsperada = fechaDevEsperada.toISOString();

console.log("\n💰 CÁLCULO DE MULTAS\n");

// Devolver libro con retraso
const { mensaje: msgDev, multa, diasRetraso } = bibliotecaAvanzada.devolverLibro(prestamoConRetraso.id);
console.log(msgDev);
if (multa.tieneMulta) {
  console.log(`⚠️ Retraso de ${diasRetraso} días`);
  console.log(`💵 Multa: $${multa.montoTotal} (${multa.montoPorDia}/día)`);
}

// Verificar multas pendientes
console.log("\n📋 Multas pendientes de usuarios:");
Array.from(usuarios.keys()).forEach(userId => {
  const multas = bibliotecaAvanzada.obtenerMultasPendientes(userId);
  if (multas.length > 0) {
    const usuario = usuarios.get(userId);
    console.log(`\n${usuario.nombre}:`);
    multas.forEach(({ libro, multa }) => {
      console.log(`  • "${libro.titulo}": $${multa.montoTotal} (${multa.diasRetraso} días de retraso)`);
    });
  }
});

console.log("\n\n📊 HISTORIAL DE USUARIO\n");

const historial = bibliotecaAvanzada.obtenerHistorialUsuario(2);
console.log(`Usuario: ${historial.usuario.nombre}`);
console.log(`Email: ${historial.usuario.email}`);
console.log(`Total préstamos históricos: ${historial.totalPrestamos}`);
console.log(`Multas totales pagadas: $${historial.multasTotales.toFixed(2)}`);

if (historial.prestamosActivos.length > 0) {
  console.log("\n📚 Préstamos activos:");
  historial.prestamosActivos.forEach(({ libro, autor, fechaPrestamo, fechaDevolucionEsperada, multaActual }) => {
    console.log(`  • "${libro}" - ${autor}`);
    console.log(`    Prestado: ${fechaPrestamo} | Vence: ${fechaDevolucionEsperada}`);
    if (multaActual.tieneMulta) {
      console.log(`    ⚠️ Multa acumulada: $${multaActual.montoTotal}`);
    }
  });
}

if (historial.historialCompletado.length > 0) {
  console.log("\n✅ Préstamos completados:");
  historial.historialCompletado.forEach(({ libro, fechaPrestamo, fechaDevolucion, multa }) => {
    const multaInfo = multa?.tieneMulta ? ` (Multa: $${multa.montoTotal})` : '';
    console.log(`  • "${libro}" (${fechaPrestamo} → ${fechaDevolucion})${multaInfo}`);
  });
}

console.log("\n\n🏆 REPORTES DE POPULARIDAD\n");

console.log("📈 Top 5 Libros Más Prestados:");
bibliotecaAvanzada.obtenerLibrosMasPopulares(5).forEach(({ ranking, titulo, autor, vecessPrestado, genero }) => {
  console.log(`  ${ranking}. "${titulo}" - ${autor}`);
  console.log(`     ${genero} | ${vecessPrestado} préstamos`);
});

console.log("\n📚 Estadísticas por Género:");
bibliotecaAvanzada.obtenerEstadisticasGenero().forEach(({ genero, totalLibros, disponibles, prestados, promedioPrestamosPorLibro }) => {
  console.log(`  ${genero}:`);
  console.log(`    Total: ${totalLibros} libros | Disponibles: ${disponibles} | Prestados: ${prestados}`);
  console.log(`    Promedio préstamos por libro: ${promedioPrestamosPorLibro}`);
});

console.log("\n✍️ Top 3 Autores Más Leídos:");
bibliotecaAvanzada.obtenerAutoresMasLeidos().slice(0, 3).forEach(({ autor, totalPrestamos }, index) => {
  console.log(`  ${index + 1}. ${autor} - ${totalPrestamos} préstamos totales`);
});

console.log("\n📅 Análisis por Década:");
bibliotecaAvanzada.analizarTendenciasPorAnio().forEach(({ decada, cantidadLibros, totalPrestamos, promedioPorLibro }) => {
  console.log(`  ${decada}: ${cantidadLibros} libros, ${totalPrestamos} préstamos (promedio: ${promedioPorLibro})`);
});

console.log("\n\n📊 REPORTE GENERAL COMPLETO\n");
const reporte = bibliotecaAvanzada.generarReporteCompleto();

console.log("=== RESUMEN GENERAL ===");
const { resumen } = reporte;
console.log(`📚 Total de libros: ${resumen.totalLibros}`);
console.log(`✅ Disponibles: ${resumen.disponibles}`);
console.log(`📖 Prestados actualmente: ${resumen.prestados}`);
console.log(`👥 Total usuarios: ${resumen.totalUsuarios}`);
console.log(`🔄 Préstamos activos: ${resumen.prestamosActuales}`);
console.log(`💰 Multas pendientes: $${resumen.multasPendientesTotal}`);

console.log("\n=== TOP 3 LIBROS ===");
reporte.topLibros.forEach(({ ranking, titulo, vecessPrestado }) => {
  console.log(`${ranking}. "${titulo}" - ${vecessPrestado} préstamos`);
});

console.log("\n=== TOP 3 AUTORES ===");
reporte.topAutores.forEach(({ autor, totalPrestamos }, index) => {
  console.log(`${index + 1}. ${autor} - ${totalPrestamos} préstamos`);
});

console.log("\n✨ FIN DEL REPORTE ===");