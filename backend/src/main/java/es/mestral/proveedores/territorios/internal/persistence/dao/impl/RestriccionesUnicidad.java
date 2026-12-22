package es.mestral.proveedores.territorios.internal.persistence.dao.impl;

import org.hibernate.exception.ConstraintViolationException;

import es.mestral.proveedores.comun.ConflictoUnicidadException;

/**
 * Las restricciones de unicidad de la tabla de un territorio: la clave primaria y la de su nombre. Convierte su
 * incumplimiento, que con dos escrituras simultáneas no detecta el servicio, en el conflicto del campo que lo causa.
 */
record RestriccionesUnicidad(String claveNombre, String territorio) {

	/** Si la restricción no es ninguna de las dos, devuelve la misma excepción. */
	RuntimeException traducir(ConstraintViolationException ex) {
		String restriccion = ex.getConstraintName();
		if (restriccion != null) {
			// MariaDB puede anteponer el nombre de la tabla al de la clave.
			String clave = restriccion.substring(restriccion.lastIndexOf('.') + 1);
			if ("PRIMARY".equalsIgnoreCase(clave)) {
				return new ConflictoUnicidadException("codigo", "Ya existe " + territorio + " con ese código");
			}
			if (claveNombre.equalsIgnoreCase(clave)) {
				return new ConflictoUnicidadException("nombre", "Ya existe " + territorio + " con ese nombre");
			}
		}
		return ex;
	}

}
