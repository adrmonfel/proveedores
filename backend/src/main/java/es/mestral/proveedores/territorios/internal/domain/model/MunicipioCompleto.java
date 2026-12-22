package es.mestral.proveedores.territorios.internal.domain.model;

/** Un municipio, con los datos de su provincia y de su comunidad autónoma, también sus nombres. */
public record MunicipioCompleto(Municipio municipio, Provincia provincia, Comunidad comunidad) {
}
