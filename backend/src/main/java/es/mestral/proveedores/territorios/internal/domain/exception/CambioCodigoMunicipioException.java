package es.mestral.proveedores.territorios.internal.domain.exception;

import es.mestral.proveedores.comun.BusinessException;

public class CambioCodigoMunicipioException extends BusinessException {

	public CambioCodigoMunicipioException() {
		super("El código de un municipio solo cambia al trasladarlo a otra provincia");
	}

}
