package es.mestral.proveedores.territorios.internal.domain.model;

/**
 * Un municipio y los datos de su provincia. Hace falta cuando se necesita también el nombre de esta y, como la
 * provincia lleva el código de su comunidad, para saber la comunidad del municipio (GET /api/municipios/{codigo}).
 */
public record MunicipioConProvincia(Municipio municipio, Provincia provincia) {

}
