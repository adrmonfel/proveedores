package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.domain.model.ComunidadConRecuentos;
import es.mestral.proveedores.territorios.internal.domain.model.NombreTerritorial;
import es.mestral.proveedores.territorios.internal.persistence.dao.ComunidadRecuento;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

@Component
public class ComunidadEntityMapper {

	public Comunidad toModel(ComunidadEntity entity) {
		return new Comunidad(new CodigoComunidad(entity.getCodigo()), NombreTerritorial.aNatural(entity.getNombre()));
	}

	public ComunidadEntity toEntity(Comunidad modelo) {
		return new ComunidadEntity(modelo.codigo().valor(), NombreTerritorial.aIne(modelo.nombre()));
	}

	public ComunidadConRecuentos toModel(ComunidadRecuento recuento) {
		return new ComunidadConRecuentos(toModel(recuento.comunidad()), recuento.provincias(), recuento.municipios());
	}

}
