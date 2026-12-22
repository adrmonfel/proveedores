package es.mestral.proveedores.territorios.internal.persistence.dao;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

public record ComunidadRecuento(ComunidadEntity comunidad, long provincias, long municipios) {
}
