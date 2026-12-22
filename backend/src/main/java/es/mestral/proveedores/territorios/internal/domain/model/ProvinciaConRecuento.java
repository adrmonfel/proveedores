package es.mestral.proveedores.territorios.internal.domain.model;

/** Una provincia, con los datos de su comunidad autónoma y su número de municipios. */
public record ProvinciaConRecuento(Provincia provincia, Comunidad comunidad, long municipios) {
}
