package es.mestral.proveedores.territorios.internal.domain.model;

public record Provincia(CodigoProvincia codigo, String nombre, CodigoComunidad comunidad) {
	public Provincia {
		NombreTerritorial.aIne(nombre);
	}

}
