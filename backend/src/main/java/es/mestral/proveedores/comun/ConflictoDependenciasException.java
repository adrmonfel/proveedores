package es.mestral.proveedores.comun;

/** No se puede borrar un registro porque tiene dependientes. */
public class ConflictoDependenciasException extends RuntimeException {
	private final String dependiente;
	private final long cantidad;

	public ConflictoDependenciasException(String dependiente, long cantidad, String mensaje) {
		super(mensaje);
		this.dependiente = dependiente;
		this.cantidad = cantidad;
	}

	public String getDependiente() {
		return dependiente;
	}

	public long getCantidad() {
		return cantidad;
	}
}
