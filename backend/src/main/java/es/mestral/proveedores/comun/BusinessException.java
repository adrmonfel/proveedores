package es.mestral.proveedores.comun;

/** No se cumple una regla de negocio. La API responde 422 con el mensaje, que lee el usuario. */
public class BusinessException extends RuntimeException {

	public BusinessException(String mensaje) {
		super(mensaje);
	}

}
