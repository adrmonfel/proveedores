package es.mestral.proveedores.territorios.internal.domain.model;

/** No guarda su provincia: la deduce de su código. */
public record Municipio(CodigoMunicipio codigo, String nombre) {
	public Municipio {
		NombreTerritorial.aIne(nombre);
	}

}
