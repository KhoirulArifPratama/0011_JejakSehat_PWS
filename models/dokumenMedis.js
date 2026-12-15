module.exports = (sequelize, DataTypes) => {
  const DokumenMedis = sequelize.define("DokumenMedis", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    kunjungan_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    judul: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    jenis: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    nama_berkas: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    mime_type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    ukuran_kb: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    tanggal_dokumen: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: "dokumen_medis",
    timestamps: false
  });

  DokumenMedis.associate = (models) => {
    DokumenMedis.belongsTo(models.Kunjungan, {
      foreignKey: "kunjungan_id",
      as: "kunjungan",
      onDelete: "CASCADE"
    });
  };

  return DokumenMedis;
};
