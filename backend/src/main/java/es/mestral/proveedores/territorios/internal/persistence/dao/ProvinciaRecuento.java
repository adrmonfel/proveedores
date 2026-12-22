package es.mestral.proveedores.territorios.internal.persistence.dao;

import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ProvinciaEntity;

public record ProvinciaRecuento(ProvinciaEntity provincia, ComunidadEntity comunidad, long municipios) {
}
