package es.mestral.proveedores.territorios.internal.domain.model;

public record Comunidad(CodigoComunidad codigo, String nombre) {
	public Comunidad {
		NombreTerritorial.aIne(nombre);
	}

}
