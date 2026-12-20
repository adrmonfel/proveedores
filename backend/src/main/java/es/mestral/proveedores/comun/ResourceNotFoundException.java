package es.mestral.proveedores.comun;

/** No existe lo que se pide. La API responde 404 con el mensaje, que lee el usuario. */
public class ResourceNotFoundException extends RuntimeException {

	public ResourceNotFoundException(String mensaje) {
		super(mensaje);
	}

}
