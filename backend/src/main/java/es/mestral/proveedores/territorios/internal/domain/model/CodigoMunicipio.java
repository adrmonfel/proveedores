package es.mestral.proveedores.territorios.internal.domain.model;

import java.util.regex.Pattern;

import es.mestral.proveedores.territorios.internal.domain.exception.InvalidCodigoMunicipioException;

/** Código de un municipio en el INE: cinco cifras. Las dos primeras son las de su provincia. */
public record CodigoMunicipio(String valor) {

	private static final Pattern FORMATO = Pattern.compile("[0-9]{5}");

	public CodigoMunicipio {
		if (valor == null || !FORMATO.matcher(valor).matches()) {
			throw new InvalidCodigoMunicipioException();
		}
	}

	public CodigoProvincia provincia() {
		return new CodigoProvincia(valor.substring(0, 2));
	}

}
