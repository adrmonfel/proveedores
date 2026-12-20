package es.mestral.proveedores.territorios.dto;

/** Un municipio y su provincia, con sus códigos del INE. Basta para escribir «Yecla (Murcia)» en una dirección. */
public record MunicipioResumen(String codigo, String nombre, String provinciaCodigo, String provinciaNombre) {

}
