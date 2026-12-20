package es.mestral.proveedores.territorios.internal.persistence.repository.mapper;

import org.springframework.stereotype.Component;

import es.mestral.proveedores.territorios.internal.domain.model.CodigoComunidad;
import es.mestral.proveedores.territorios.internal.domain.model.Comunidad;
import es.mestral.proveedores.territorios.internal.persistence.dao.entity.ComunidadEntity;

@Component
public class ComunidadEntityMapper {

	public Comunidad toModel(ComunidadEntity entity) {
		return new Comunidad(new CodigoComunidad(entity.getCodigo()), entity.getNombre());
	}

}
