package es.mestral.proveedores.comun;

/** El valor de un campo entra en conflicto con otro registro. */
public class ConflictoUnicidadException extends RuntimeException {
	private final String campo;

	public ConflictoUnicidadException(String campo, String mensaje) {
		super(mensaje);
		this.campo = campo;
	}

	public String getCampo() {
		return campo;
	}
}
